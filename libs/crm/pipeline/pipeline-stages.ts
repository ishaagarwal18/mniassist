import { readApiError } from '@autoreach/core/util/api-error';
import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { grantedPolicy } from '@autoreach/core/auth/permission';
import { PipelineStore } from '@autoreach/core/services/pipeline.service';
import { EnquiryStage, PipelineStageDto, SalesPipelineDto } from '@autoreach/api/pipeline';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArButton, ArChip, ArDialog } from '@autoreach/ui';
import { ArSelect } from '@autoreach/ui/select';
import { ArLeadRotationPanel } from './lead-rotation-panel';

/** What an open stage can count as. Won and Lost are built in and fixed. */
const BUCKETS: { value: EnquiryStage; label: string; hint: string }[] = [
  { value: EnquiryStage.New, label: 'New', hint: 'A fresh enquiry' },
  { value: EnquiryStage.Qualified, label: 'Qualified', hint: 'Confirmed as real' },
  { value: EnquiryStage.SiteVisit, label: 'Site visit', hint: 'Being surveyed or scoped' },
  { value: EnquiryStage.Quoted, label: 'Quoted', hint: 'A price has gone out' },
  { value: EnquiryStage.Negotiation, label: 'Negotiation', hint: 'Close to a decision' },
];

type Dialog =
  | { kind: 'pipeline' }
  | { kind: 'rename-pipeline'; pipeline: SalesPipelineDto }
  | { kind: 'delete-pipeline'; pipeline: SalesPipelineDto }
  | { kind: 'stage'; stage: PipelineStageDto | null }
  | { kind: 'delete-stage'; stage: PipelineStageDto };

/**
 * Pipelines and their stages. A workspace can run several sales processes, each with its own stages. Every
 * stage says which of the built-in seven it counts as, because scoring, reports, CRM sync and automations
 * all read that; Won and Lost are always present, always last, and can be renamed but nothing else.
 */
@Component({
  selector: 'ar-pipeline-stages',
  imports: [ArTopbar, ArButton, ArChip, ArDialog, ArLeadRotationPanel, ArSelect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pipeline-stages.html',
  styleUrl: './pipeline-stages.scss',
})
export class ArPipelineStages {
  private readonly permissions = inject(PermissionService);
  private readonly store = inject(PipelineStore);

  protected readonly canManage = grantedPolicy('AutoReach.Pipeline.Manage', this.permissions);

  protected readonly pipelines = this.store.pipelines;
  protected readonly buckets = BUCKETS;

  private readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(() => {
    const all = this.pipelines();
    return all.find((p) => p.id === this.selectedId()) ?? all.find((p) => p.isDefault) ?? all.at(0);
  });
  protected readonly openStages = computed(() =>
    (this.selected()?.stages ?? []).filter((s) => !s.isFixed),
  );

  protected readonly dialog = signal<Dialog | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly dragStageId = signal<string | null>(null);
  protected readonly dropTarget = signal<{ id: string; position: 'before' | 'after' } | null>(null);

  // dialog fields
  protected readonly name = signal('');
  protected readonly bucket = signal<EnquiryStage>(EnquiryStage.Qualified);
  protected readonly copyFrom = signal('');
  protected readonly moveTo = signal('');

  protected select(id: string | undefined): void {
    this.selectedId.set(id ?? null);
  }

  protected bucketLabel(b: EnquiryStage | undefined): string {
    return BUCKETS.find((x) => x.value === b)?.label ?? (b === EnquiryStage.Won ? 'Won' : 'Lost');
  }

  protected stageAccent(b: EnquiryStage | undefined): string {
    switch (b) {
      case EnquiryStage.New:
        return 'new';
      case EnquiryStage.Qualified:
        return 'qualified';
      case EnquiryStage.SiteVisit:
        return 'site-visit';
      case EnquiryStage.Quoted:
        return 'quoted';
      case EnquiryStage.Negotiation:
        return 'negotiation';
      case EnquiryStage.Won:
        return 'won';
      case EnquiryStage.Lost:
        return 'lost';
      default:
        return 'qualified';
    }
  }

  protected others(p: SalesPipelineDto): SalesPipelineDto[] {
    return this.pipelines().filter((x) => x.id !== p.id);
  }

  protected otherOpenStages(stage: PipelineStageDto): PipelineStageDto[] {
    return this.openStages().filter((s) => s.id !== stage.id);
  }

  // ---- opening dialogs ---------------------------------------------------------

  protected open(d: Dialog): void {
    this.error.set(null);
    this.moveTo.set('');
    this.copyFrom.set('');
    if (d.kind === 'rename-pipeline') this.name.set(d.pipeline.name ?? '');
    else if (d.kind === 'stage') {
      this.name.set(d.stage?.name ?? '');
      this.bucket.set(d.stage?.bucket ?? EnquiryStage.Qualified);
    } else this.name.set('');
    this.dialog.set(d);
  }

  protected close(): void {
    this.dialog.set(null);
  }

  // ---- actions -----------------------------------------------------------------

  protected async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await action();
      this.close();
    } catch (e: unknown) {
      this.error.set(this.message(e));
    } finally {
      this.busy.set(false);
    }
  }

  protected saveDialog(): Promise<void> {
    const d = this.dialog();
    const name = this.name().trim();
    if (!d) return Promise.resolve();
    if ((d.kind === 'pipeline' || d.kind === 'rename-pipeline' || d.kind === 'stage') && !name) {
      this.error.set('A name is required.');
      return Promise.resolve();
    }

    switch (d.kind) {
      case 'pipeline':
        return this.run(async () => {
          await this.store.createPipeline(name, this.copyFrom() || undefined);
        });
      case 'rename-pipeline':
        return this.run(() => this.store.renamePipeline(d.pipeline.id!, name));
      case 'stage': {
        const pipeline = this.selected();
        return this.run(() =>
          d.stage
            ? this.store.saveStage(
              d.stage.id!,
              name,
              d.stage.isFixed ? d.stage.bucket! : this.bucket(),
            )
            : this.store.addStage(pipeline!.id!, name, this.bucket()),
        );
      }
      case 'delete-pipeline':
        return this.run(async () => {
          await this.store.deletePipeline(d.pipeline.id!, this.moveTo() || undefined);
          this.selectedId.set(null);
        });
      case 'delete-stage':
        return this.run(() => this.store.deleteStage(d.stage.id!, this.moveTo() || undefined));
    }
  }

  protected async makeDefault(p: SalesPipelineDto): Promise<void> {
    await this.run(() => this.store.makeDefaultPipeline(p.id!));
  }

  protected canMove(stage: PipelineStageDto, by: -1 | 1): boolean {
    const open = this.openStages();
    const at = open.findIndex((s) => s.id === stage.id);
    return at >= 0 && at + by >= 0 && at + by < open.length;
  }

  protected async move(stage: PipelineStageDto, by: -1 | 1): Promise<void> {
    if (!this.canMove(stage, by)) return;
    const ids = this.openStages().map((s) => s.id!);
    const at = ids.indexOf(stage.id!);
    [ids[at], ids[at + by]] = [ids[at + by], ids[at]];
    await this.run(() => this.store.reorderStages(this.selected()!.id!, ids));
  }

  protected onStageDragStart(event: DragEvent, stage: PipelineStageDto): void {
    if (stage.isFixed || !this.canManage() || this.busy() || !stage.id) {
      event.preventDefault();
      return;
    }
    this.dragStageId.set(stage.id);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', stage.id);
    }
  }

  protected onStageDragOver(event: DragEvent, stage: PipelineStageDto): void {
    const draggingId = this.dragStageId();
    if (stage.isFixed || !draggingId || draggingId === stage.id || !stage.id) return;
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
    const row = event.currentTarget as HTMLElement;
    const rect = row.getBoundingClientRect();
    const position: 'before' | 'after' =
      event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    const current = this.dropTarget();
    if (current?.id !== stage.id || current?.position !== position) {
      this.dropTarget.set({ id: stage.id, position });
    }
  }

  protected onStageDragLeave(event: DragEvent, stage: PipelineStageDto): void {
    const row = event.currentTarget as HTMLElement;
    if (row && event.relatedTarget && row.contains(event.relatedTarget as Node)) return;
    if (this.dropTarget()?.id === stage.id) {
      this.dropTarget.set(null);
    }
  }

  protected async onStageDrop(event: DragEvent, targetStage: PipelineStageDto): Promise<void> {
    event.preventDefault();
    const sourceId = this.dragStageId() ?? event.dataTransfer?.getData('text/plain') ?? null;
    const position = this.dropTarget()?.position ?? 'before';
    this.dragStageId.set(null);
    this.dropTarget.set(null);

    if (!sourceId || targetStage.isFixed || !targetStage.id || sourceId === targetStage.id) return;

    const currentIds = this.openStages().map((s) => s.id!);
    if (!currentIds.includes(sourceId) || !currentIds.includes(targetStage.id)) return;

    const reordered = currentIds.filter((id) => id !== sourceId);
    const targetIdx = reordered.indexOf(targetStage.id);
    const insertIdx = position === 'after' ? targetIdx + 1 : targetIdx;
    reordered.splice(insertIdx, 0, sourceId);

    const unchanged = currentIds.every((id, i) => id === reordered[i]);
    if (unchanged) return;

    await this.run(() => this.store.reorderStages(this.selected()!.id!, reordered));
  }

  protected onStageDragEnd(): void {
    this.dragStageId.set(null);
    this.dropTarget.set(null);
  }

  private message(e: unknown): string {
    const err = e as { error?: { error?: { message?: string } }; message?: string };
    return readApiError(err, 'That could not be saved.');
  }
}
