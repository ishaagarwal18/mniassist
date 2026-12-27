import { PermissionService } from '@abp/ng.core';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AssetDocumentKind } from '@autoreach/api/pipeline/asset-document-kind.enum';
import { AssetDocumentService } from '@autoreach/api/pipeline/asset-document.service';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArBanner, ArButton, ArChip, ArState } from '@autoreach/ui';
import { savePdf } from '@autoreach/crm';
import {
  DOCUMENT_KINDS,
  documentKindLabel,
  fileProblem,
  formatSize,
  groupDocuments,
  guessKind,
  toDocView,
  type DocView,
} from './machine-documents.logic';

/**
 * The machine's documents: manuals, drawings, PLC program backups and photos, with versions. Uploading a file under a name that is
 * already there adds the next version and keeps the old ones.
 */
@Component({
  selector: 'ar-machine-documents',
  imports: [ArButton, ArBanner, ArChip, ArState, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './machine-documents.html',
  styleUrl: './machine-documents.scss',
})
export class ArMachineDocuments {
  readonly assetId = input.required<string>();

  private readonly api = inject(AssetDocumentService);
  private readonly toasts = inject(ToastService);
  private readonly dialogs = inject(ConfirmService);
  private readonly permissions = inject(PermissionService);

  protected readonly canManage = grantedPolicy(
    'AutoReach.InstalledBase.Documents.Manage',
    this.permissions,
  );

  protected readonly kinds = DOCUMENT_KINDS;
  protected readonly kindLabel = documentKindLabel;
  protected readonly formatSize = formatSize;

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly docs = signal<DocView[]>([]);
  protected readonly groups = computed(() => groupDocuments(this.docs()));
  protected readonly expanded = signal<ReadonlySet<string>>(new Set());

  protected readonly formOpen = signal(false);
  protected readonly file = signal<File | null>(null);
  protected readonly kind = signal<AssetDocumentKind>(AssetDocumentKind.Other);
  protected readonly name = signal('');
  protected readonly note = signal('');
  protected readonly fileError = signal<string | null>(null);

  constructor() {
    effect(() => {
      this.assetId();
      void this.load();
    });
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const list = await firstValueFrom(this.api.getList({ assetId: this.assetId() }));
      this.docs.set((list ?? []).map(toDocView));
    } catch (e) {
      this.error.set(readApiError(e, 'The documents could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected openForm(): void {
    this.file.set(null);
    this.name.set('');
    this.note.set('');
    this.kind.set(AssetDocumentKind.Other);
    this.fileError.set(null);
    this.formOpen.set(true);
  }

  protected pick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const picked = input.files?.[0] ?? null;
    input.value = '';
    this.file.set(picked);
    this.fileError.set(picked ? fileProblem(picked) : null);
    if (picked) this.kind.set(guessKind(picked.name));
  }

  protected async upload(): Promise<void> {
    const file = this.file();
    if (!file || this.fileError()) return;
    this.busy.set(true);
    try {
      const body = new FormData();
      body.append('assetId', this.assetId());
      body.append('kind', String(this.kind()));
      if (this.name().trim()) body.append('name', this.name().trim());
      if (this.note().trim()) body.append('note', this.note().trim());
      body.append('file', file, file.name);
      const saved = await firstValueFrom(this.api.upload(body));
      this.toasts.success(
        (saved.version ?? 1) > 1 ? `Saved as version ${saved.version}.` : 'Document added.',
      );
      this.formOpen.set(false);
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The document could not be added.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async download(d: DocView): Promise<void> {
    this.busy.set(true);
    try {
      const blob = await firstValueFrom(this.api.download({ documentId: d.id }));
      savePdf(blob, d.name);
    } catch (e) {
      this.toasts.error(readApiError(e, 'The document could not be downloaded.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async toggleShared(d: DocView): Promise<void> {
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.setShared(d.id, !d.shared));
      this.toasts.success(
        d.shared
          ? 'No longer shared with the customer.'
          : 'Shared: the customer can download it from their portal.',
      );
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'Sharing could not be changed.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(d: DocView): Promise<void> {
    const ok = await this.dialogs.confirm({
      title: `Remove ${d.name}${d.version > 1 ? ' (version ' + d.version + ')' : ''}?`,
      message: 'It no longer appears here. Other versions stay.',
      confirmText: 'Remove',
    });
    if (!ok) return;
    try {
      await firstValueFrom(this.api.delete(d.id));
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The document could not be removed.'));
    }
  }

  protected toggle(key: string): void {
    this.expanded.update((s) => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  protected keyOf(g: { kind: AssetDocumentKind; name: string }): string {
    return `${g.kind}|${g.name.toUpperCase()}`;
  }
}
