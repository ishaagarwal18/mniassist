import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ArMachineDocuments } from '../machine/machine-documents';
import { ArMachineOverview } from '../machine/machine-overview';
import { ArMachineTimeline } from '../machine/machine-timeline';
import { InstalledAssetService } from '@autoreach/api/pipeline/installed-asset.service';
import { InstalledComponentService } from '@autoreach/api/pipeline/installed-component.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArBrand } from '@autoreach/layout/brand';
import { ArBanner, ArState } from '@autoreach/ui';
import {
  FIELD_MACHINE_TABS,
  type FieldMachineTab,
  type MachineHeader,
  type PartRow,
  sortParts,
  toHeader,
  toPartRow,
} from './field-machine.logic';

/**
 * One machine's twin on the phone: how it is doing, its parts, its timeline (with "Log a change") and its documents. No app shell,
 * like the field app it opens from. It reuses the machine page's own panels, so what an engineer sees here is what the office sees.
 */
@Component({
  selector: 'ar-field-machine',
  imports: [
    ArBrand,
    ArBanner,
    ArState,
    RouterLink,
    ArMachineOverview,
    ArMachineTimeline,
    ArMachineDocuments,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './field-machine.html',
  styleUrl: './field-machine.scss',
})
export class ArFieldMachine {
  private readonly assets = inject(InstalledAssetService);
  private readonly components = inject(InstalledComponentService);

  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  protected readonly tabs = FIELD_MACHINE_TABS;

  protected readonly tab = signal<FieldMachineTab>('status');
  protected readonly header = signal<MachineHeader | null>(null);
  protected readonly parts = signal<PartRow[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const [asset, parts] = await Promise.all([
        firstValueFrom(this.assets.get(this.id)),
        firstValueFrom(this.components.getList(this.id)),
      ]);
      this.header.set(toHeader(asset));
      this.parts.set(sortParts((parts ?? []).map(toPartRow)));
    } catch (e) {
      this.error.set(readApiError(e, 'The machine could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }
}
