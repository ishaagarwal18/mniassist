import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AssetSiteService } from '@autoreach/api/pipeline/asset-site.service';
import type { CreateUpdateAssetSiteDto } from '@autoreach/api/pipeline/models';
import { CustomerAccountService } from '@autoreach/api/contacts/customer-account.service';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArBanner, ArButton, ArChip, ArState } from '@autoreach/ui';
import { ArGrid } from '@autoreach/ui/grid';
import { GridModule } from '@syncfusion/ej2-angular-grids';
import { type SiteProposal, type SiteRow, toProposal, toSiteRow } from './sites.logic';

interface SiteForm {
  name: string;
  city: string;
  address: string;
  accountId: string;
}

const BLANK: SiteForm = { name: '', city: '', address: '', accountId: '' };

/**
 * Asset twin, plant sites. A customer plant as a record, with how many machines stand in it, and the one-time
 * proposal that turns today's free-text site names into sites a person confirms.
 */
@Component({
  selector: 'ar-sites-page',
  imports: [ArGrid, GridModule, ArTopbar, ArButton, ArBanner, ArChip, ArState, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sites-page.html',
  styleUrl: './sites-page.scss',
})
export class ArSitesPage {
  private readonly api = inject(AssetSiteService);
  private readonly accountsApi = inject(CustomerAccountService);
  private readonly toasts = inject(ToastService);
  private readonly dialogs = inject(ConfirmService);
  private readonly permissions = inject(PermissionService);

  protected readonly canManage = grantedPolicy(
    'AutoReach.InstalledBase.Sites.Manage',
    this.permissions,
  );

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly sites = signal<SiteRow[]>([]);
  protected readonly filter = signal('');

  protected readonly accounts = signal<{ id: string; name: string }[]>([]);
  protected readonly formOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly form = signal<SiteForm>({ ...BLANK });

  protected readonly proposals = signal<SiteProposal[]>([]);
  protected readonly picked = signal<ReadonlySet<string>>(new Set());

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const page = await firstValueFrom(
        this.api.getList({ filter: this.filter() || undefined, maxResultCount: 200 }),
      );
      this.sites.set((page.items ?? []).map(toSiteRow));
      if (this.canManage()) {
        this.proposals.set((await firstValueFrom(this.api.getBackfillProposals())).map(toProposal));
      }
    } catch (e) {
      this.error.set(readApiError(e, 'The sites could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected search(value: string): void {
    this.filter.set(value);
    void this.load();
  }

  protected async openNew(): Promise<void> {
    this.editingId.set(null);
    this.form.set({ ...BLANK });
    this.formOpen.set(true);
    await this.loadAccounts();
  }

  protected async openEdit(s: SiteRow): Promise<void> {
    this.editingId.set(s.id);
    this.form.set({
      name: s.name,
      city: s.city ?? '',
      address: s.address ?? '',
      accountId: s.accountId ?? '',
    });
    this.formOpen.set(true);
    await this.loadAccounts();
  }

  protected patch(p: Partial<SiteForm>): void {
    this.form.update((f) => ({ ...f, ...p }));
  }

  private async loadAccounts(): Promise<void> {
    if (this.accounts().length) return;
    try {
      const page = await firstValueFrom(this.accountsApi.getList({ maxResultCount: 200 }));
      this.accounts.set((page.items ?? []).map((a) => ({ id: a.id ?? '', name: a.name ?? '' })));
    } catch {
      // The account is optional; the form still works without the list.
    }
  }

  protected async save(): Promise<void> {
    const f = this.form();
    if (!f.name.trim()) {
      this.toasts.warning('Give the site a name.');
      return;
    }
    const body: CreateUpdateAssetSiteDto = {
      name: f.name.trim(),
      city: f.city.trim() || null,
      address: f.address.trim() || null,
      accountId: f.accountId || null,
      geoLat: null,
      geoLng: null,
    };
    this.busy.set(true);
    try {
      const id = this.editingId();
      if (id) {
        const current = this.sites().find((s) => s.id === id);
        await firstValueFrom(
          this.api.update(id, {
            ...body,
            geoLat: current?.geoLat ?? null,
            geoLng: current?.geoLng ?? null,
          }),
        );
      } else {
        await firstValueFrom(this.api.create(body));
      }
      this.formOpen.set(false);
      this.toasts.success('Site saved.');
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The site could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(s: SiteRow): Promise<void> {
    const ok = await this.dialogs.confirm({
      title: `Delete ${s.name}?`,
      message: 'Only an empty site can be deleted: move its machines and remove its tree first.',
      confirmText: 'Delete',
    });
    if (!ok) return;
    try {
      await firstValueFrom(this.api.delete(s.id));
      this.toasts.success('Site deleted.');
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The site could not be deleted.'));
    }
  }

  protected toggle(key: string, on: boolean): void {
    this.picked.update((p) => {
      const next = new Set(p);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  protected pickAll(on: boolean): void {
    this.picked.set(on ? new Set(this.proposals().map((p) => p.key)) : new Set());
  }

  protected async applyBackfill(): Promise<void> {
    const keys = [...this.picked()];
    if (!keys.length) return;
    this.busy.set(true);
    try {
      const r = await firstValueFrom(this.api.applyBackfill({ keys }));
      this.picked.set(new Set());
      this.toasts.success(
        `Created ${r.sitesCreated} site${r.sitesCreated === 1 ? '' : 's'} and placed ${r.machinesPlaced} machine${r.machinesPlaced === 1 ? '' : 's'}.`,
      );
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The sites could not be created.'));
    } finally {
      this.busy.set(false);
    }
  }
}
