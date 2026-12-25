import { readError } from '@autoreach/core/util/api-error';
import { PermissionService } from '@abp/ng.core';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { grantedPolicy } from '@autoreach/core/auth/permission';
import {
  EnquiryCard,
  PickerOption,
  PipelineStore,
} from '@autoreach/core/services/pipeline.service';
import { LeadSource } from '@autoreach/api/pipeline';
import { inrCompact } from '@autoreach/core/util/format';
import { ArTopbar } from '@autoreach/layout/topbar';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { ArButton, ArDialog, ArIcon } from '@autoreach/ui';
import { ArSelect } from '@autoreach/ui/select';
import { ArEnquiryDrawer } from './enquiry-drawer';
import { ArContactPicker } from '@autoreach/communication';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { withOptionNames } from '@autoreach/core/pick-lists/option-names';

/** A board column's key: the stage's id, or the built-in bucket where there is none. */
const columnKey = (stageId: string | undefined, stage: string) => stageId ?? stage;

/**
 * Enquiry pipeline (M10). A Syncfusion Kanban with a column per stage. A card is
 * dragged to another stage, or advanced one stage with its button; either way the
 * API records the move and the stage-change event, so the board is a view over the
 * real pipeline rather than a local kanban. Opening a card slides in the detail
 * drawer without leaving the board.
 */
@Component({
  selector: 'ar-enquiries',
  imports: [
    ArTopbar,
    ArButton,
    ArIcon,
    ArDialog,
    ArEnquiryDrawer,
    ArContactPicker,
    ArSelect,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enquiries.html',
  // Split so each part stays under the 16 kB per-stylesheet budget; applied in this order.
  styleUrls: ['./enquiries.scss', './enquiries-2.scss'],
})
export class ArEnquiries {
  protected readonly i18n = inject(LanguageService);
  private readonly permissions = inject(PermissionService);
  protected readonly canViewAll = grantedPolicy('AutoReach.Pipeline.ViewAll', this.permissions);
  private readonly toasts = inject(ToastService);
  private readonly store = inject(PipelineStore);
  private readonly router = inject(Router);

  protected readonly canCreate = grantedPolicy('AutoReach.Pipeline.Create', this.permissions);
  protected readonly canManage = grantedPolicy('AutoReach.Pipeline.Manage', this.permissions);

  protected readonly pipelines = this.store.pipelines;
  protected readonly currentPipeline = this.store.currentPipeline;

  protected readonly board = this.store.board;
  protected readonly loading = this.store.loading;
  protected readonly boardError = this.store.boardError;
  protected retryBoard(): void {
    this.store.retryBoard();
  }
  protected readonly openCount = this.store.openEnquiryCount;
  protected readonly pipelineValue = this.store.pipelineValueInPaise;

  protected readonly hotLeadsCount = computed(
    () => this.cards().filter((c) => c.card?.band === 'hot').length,
  );
  protected readonly avgDealValue = computed(() => {
    const count = this.openCount();
    return count > 0 ? Math.round(this.pipelineValue() / count) : 0;
  });

  private readonly pendingMoves = signal<Record<string, string>>({});
  protected readonly dragOverCol = signal<string | null>(null);
  protected readonly draggedCardId = signal<string | null>(null);
  private draggedCard: EnquiryCard | null = null;
  protected readonly moveError = signal<string | null>(null);

  /** Optimistically reflects drag-and-drop / advance moves without reloading or flashing the board. */
  protected readonly displayBoard = computed(() => {
    const base = this.board();
    const moves = this.pendingMoves();
    const movingIds = Object.keys(moves);
    if (movingIds.length === 0) return base;

    const movedCards = new Map<string, EnquiryCard>();
    for (const col of base) {
      const colKey = columnKey(col.stageId, col.stage);
      for (const c of col.cards) {
        const target = moves[c.id];
        if (target && target !== colKey) {
          movedCards.set(c.id, c);
        }
      }
    }
    if (movedCards.size === 0) return base;

    return base.map((col) => {
      const colKey = columnKey(col.stageId, col.stage);
      const targetCol = col;
      const retained = col.cards.filter((c) => !movedCards.has(c.id));
      const incoming: EnquiryCard[] = [];
      for (const card of movedCards.values()) {
        if (moves[card.id] === colKey) {
          incoming.push({
            ...card,
            stageId: targetCol.stageId,
            stage: targetCol.stage,
            daysInStage: 0,
          });
        }
      }
      const nextCards = [...incoming, ...retained];
      return {
        ...col,
        cards: nextCards,
        count: nextCards.length,
        valueInPaise: nextCards.reduce((sum, item) => sum + (item.valueInPaise ?? 0), 0),
      };
    });
  });

  protected readonly columns = computed(() => this.displayBoard());
  protected readonly cards = computed(() =>
    this.displayBoard().flatMap((col) =>
      col.cards.map((card) => ({ ...card, column: columnKey(col.stageId, col.stage), card })),
    ),
  );

  constructor() {
    // Drop optimistic entries once the server board reflects each moved card cleanly.
    effect(() => {
      const cols = this.board();
      const pending = untracked(() => this.pendingMoves());
      const ids = Object.keys(pending);
      if (ids.length === 0) return;

      const settled: string[] = [];
      for (const id of ids) {
        const target = pending[id];
        const col = cols.find((c) => columnKey(c.stageId, c.stage) === target);
        if (col?.cards.some((c) => c.id === id)) {
          settled.push(id);
        }
      }
      if (settled.length > 0) {
        untracked(() =>
          this.pendingMoves.update((prev) => {
            const next = { ...prev };
            for (const id of settled) delete next[id];
            return next;
          }),
        );
      }
    });
  }

  protected colKey(col: { stageId?: string; stage: string }): string {
    return columnKey(col.stageId, col.stage);
  }

  protected dragStart(event: DragEvent, card: EnquiryCard): void {
    this.draggedCard = card;
    this.draggedCardId.set(card.id);
    event.dataTransfer?.setData('text/plain', card.id);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  protected dragEnd(): void {
    this.draggedCard = null;
    this.draggedCardId.set(null);
    this.dragOverCol.set(null);
  }

  protected allowDrop(event: DragEvent, targetColKey: string): void {
    if (!this.draggedCard) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    if (this.dragOverCol() !== targetColKey) {
      this.dragOverCol.set(targetColKey);
    }
  }

  protected dragLeaveCol(event: DragEvent, targetColKey: string): void {
    const currentTarget = event.currentTarget as HTMLElement | null;
    const related = event.relatedTarget as Node | null;
    if (currentTarget && related && currentTarget.contains(related)) return;
    if (this.dragOverCol() === targetColKey) {
      this.dragOverCol.set(null);
    }
  }

  protected dropOnCol(event: DragEvent, targetColKey: string): void {
    event.preventDefault();
    const card = this.draggedCard;
    this.dragEnd();
    if (!card || targetColKey === columnKey(card.stageId, card.stage)) return;
    void this.moveCardOptimistic(card, targetColKey);
  }

  private async moveCardOptimistic(card: EnquiryCard, targetColKey: string): Promise<void> {
    this.moveError.set(null);
    this.pendingMoves.update((prev) => ({ ...prev, [card.id]: targetColKey }));
    try {
      await this.store.moveEnquiryToStage(card.id, targetColKey);
    } catch (e: unknown) {
      this.pendingMoves.update((prev) => {
        const next = { ...prev };
        delete next[card.id];
        return next;
      });
      this.moveError.set(readError(e, 'The enquiry could not be moved.'));
    }
  }

  protected getInitials(name?: string): string {
    if (!name) return 'EN';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }

  protected stageTheme(key: string): string {
    const col = this.displayBoard().find((c) => columnKey(c.stageId, c.stage) === key);
    const s = ((col?.label || col?.stage) ?? '').toLowerCase();
    if (s.includes('qualif')) return 'qualified';
    if (s.includes('quote')) return 'quoted';
    if (s.includes('negot')) return 'negotiation';
    if (s.includes('site') || s.includes('visit')) return 'site-visit';
    if (s.includes('won')) return 'won';
    if (s.includes('lost')) return 'lost';
    if (s.includes('new') || s.includes('lead')) return 'new';
    return 'default';
  }

  /** A link can open one enquiry straight away: /enquiries?open={id} (the dealer network's accepted leads use it). */
  protected readonly selectedId = signal<string | null>(
    inject(ActivatedRoute).snapshot.queryParamMap.get('open'),
  );

  // ---- New enquiry dialog ---------------------------------------------
  protected readonly sources = withOptionNames('lead.source', [
    { value: LeadSource.Manual, label: 'Entered manually' },
    { value: LeadSource.Website, label: 'Website' },
    { value: LeadSource.ClickToWhatsApp, label: 'Click-to-WhatsApp ad' },
    { value: LeadSource.Exhibition, label: 'Exhibition' },
    { value: LeadSource.Referral, label: 'Referral' },
    { value: LeadSource.Dealer, label: 'Dealer' },
  ]);
  protected readonly dialogOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly contact = signal<PickerOption | null>(null);
  protected readonly title = signal('');
  protected readonly requirement = signal('');
  protected readonly valueRupees = signal('');
  protected readonly source = signal<LeadSource>(LeadSource.Manual);

  protected openDialog(): void {
    this.contact.set(null);
    this.title.set('');
    this.requirement.set('');
    this.valueRupees.set('');
    this.source.set(LeadSource.Manual);
    this.error.set(null);
    this.dialogOpen.set(true);
  }

  protected async createEnquiry(): Promise<void> {
    const c = this.contact();
    if (!c) {
      this.toasts.warning('Pick the contact this enquiry is for.', 'Enquiry');
      return;
    }
    if (!this.title().trim()) {
      this.toasts.warning('Give the enquiry a short title.', 'Enquiry');
      return;
    }
    const rupees = Number(this.valueRupees().replace(/[^\d.]/g, ''));
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.store.createEnquiry({
        contactId: c.id,
        pipelineId: this.store.pipelineId() ?? undefined,
        source: this.source(),
        title: this.title().trim(),
        requirement: this.requirement().trim() || undefined,
        estimatedValueInPaise: rupees > 0 ? Math.round(rupees * 100) : undefined,
      });
      this.dialogOpen.set(false);
    } catch (e: unknown) {
      this.error.set(readError(e, 'The enquiry could not be created.'));
    } finally {
      this.saving.set(false);
    }
  }

  protected value(paise?: number): string {
    return paise == null ? '—' : inrCompact(paise / 100);
  }

  protected next(card: EnquiryCard): { stageId: string; label: string } | undefined {
    return this.store.nextStageOf(this.currentPipeline()?.id, card.stageId, card.stage);
  }

  protected async advance(card: EnquiryCard, event: Event): Promise<void> {
    event.stopPropagation();
    const target = this.next(card);
    if (target) {
      await this.moveCardOptimistic(card, target.stageId);
    }
  }

  protected choosePipeline(id: string): void {
    this.store.pipelineId.set(id);
  }

  protected managePipelines(): void {
    void this.router.navigate(['/enquiries/pipelines']);
  }
}
