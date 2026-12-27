import { PermissionService } from '@abp/ng.core';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { environment } from '@env/environment';
import { firstValueFrom } from 'rxjs';

import { InstalledComponentService } from '@autoreach/api/pipeline/installed-component.service';
import { TelemetryService } from '@autoreach/api/telemetry/telemetry.service';
import { TagState } from '@autoreach/api/telemetry/tag-state.enum';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArBanner, ArButton, ArChip, ArState } from '@autoreach/ui';
import {
  agentSettings,
  ago,
  buildChart,
  deviceStatus,
  formatValue,
  formProblem,
  needsMapping,
  RANGES,
  rangeHours,
  sortTags,
  stateLabel,
  stateTone,
  tagName,
  toDevice,
  toForm,
  toPoints,
  toTag,
  toUpdate,
  type DeviceView,
  type RangeId,
  type TagForm,
  type TagView,
} from './machine-live.logic';

type LimitKey = 'warnLow' | 'warnHigh' | 'criticalLow' | 'criticalHigh';

const CHART_W = 640;
const CHART_H = 160;

/**
 * Live readings for one machine, from an edge agent at the customer's site. Devices (one token each, shown once), the tags the agent
 * reports (named by whoever set the agent up, then labelled here with limits), and a chart of each. The agent only pushes readings
 * out: nothing here connects to the plant or writes to a machine.
 */
@Component({
  selector: 'ar-machine-live',
  imports: [ArButton, ArBanner, ArChip, ArState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './machine-live.html',
  styleUrl: './machine-live.scss',
})
export class ArMachineLive {
  readonly assetId = input.required<string>();

  private readonly api = inject(TelemetryService);
  private readonly components = inject(InstalledComponentService);
  private readonly toasts = inject(ToastService);
  private readonly dialogs = inject(ConfirmService);
  private readonly permissions = inject(PermissionService);

  protected readonly canManage = grantedPolicy(
    'AutoReach.InstalledBase.Telemetry.Manage',
    this.permissions,
  );

  protected readonly TagState = TagState;
  protected readonly ranges = RANGES;
  protected readonly stateLabel = stateLabel;
  protected readonly stateTone = stateTone;
  protected readonly tagName = tagName;
  protected readonly needsMapping = needsMapping;
  protected readonly formatValue = formatValue;
  protected readonly ago = ago;
  protected readonly deviceStatus = deviceStatus;
  protected readonly limitFields: { key: LimitKey; label: string }[] = [
    { key: 'warnLow', label: 'Warning below' },
    { key: 'warnHigh', label: 'Warning above' },
    { key: 'criticalLow', label: 'Critical below' },
    { key: 'criticalHigh', label: 'Critical above' },
  ];
  protected readonly chartWidth = CHART_W;
  protected readonly chartHeight = CHART_H;

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly devices = signal<DeviceView[]>([]);
  protected readonly tags = signal<TagView[]>([]);
  protected readonly sorted = computed(() => sortTags(this.tags()));
  protected readonly parts = signal<{ id: string; label: string }[]>([]);

  // Adding a device
  protected readonly newName = signal('');
  protected readonly issued = signal<{ name: string; settings: string } | null>(null);

  // Editing a tag
  protected readonly editing = signal<string | null>(null);
  protected readonly form = signal<TagForm | null>(null);
  protected readonly formError = computed(() => {
    const f = this.form();
    return f ? formProblem(f) : null;
  });

  // The chart
  protected readonly charted = signal<string | null>(null);
  protected readonly range = signal<RangeId>('7d');
  protected readonly points = signal<ReturnType<typeof toPoints>>([]);
  protected readonly chart = computed(() => {
    const tag = this.tags().find((t) => t.id === this.charted());
    return buildChart(this.points(), CHART_W, CHART_H, {
      warn: [tag?.warnLow ?? null, tag?.warnHigh ?? null],
      critical: [tag?.criticalLow ?? null, tag?.criticalHigh ?? null],
    });
  });
  protected readonly chartedTag = computed(
    () => this.tags().find((t) => t.id === this.charted()) ?? null,
  );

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
      const input = { assetId: this.assetId() };
      const [devices, tags] = await Promise.all([
        firstValueFrom(this.api.getDevices(input)),
        firstValueFrom(this.api.getTags(input)),
      ]);
      this.devices.set((devices ?? []).map(toDevice));
      this.tags.set((tags ?? []).map(toTag));
      if (!this.charted() && this.tags().length) await this.chartTag(sortTags(this.tags())[0].id);
    } catch (e) {
      this.error.set(readApiError(e, 'The live readings could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }

  // ---- devices ----

  protected async addDevice(): Promise<void> {
    const name = this.newName().trim();
    if (!name) {
      this.toasts.warning('Give the device a name, for example "Line 3 gateway".');
      return;
    }
    this.busy.set(true);
    try {
      const issued = await firstValueFrom(this.api.issueDevice({ assetId: this.assetId(), name }));
      this.issued.set({
        name: issued.device?.name ?? name,
        settings: agentSettings(
          environment.apis['AutoReach']?.url ?? environment.apis.default.url,
          issued.token ?? '',
        ),
      });
      this.newName.set('');
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The device could not be added.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async copySettings(): Promise<void> {
    const text = this.issued()?.settings;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      this.toasts.success('Copied.');
    } catch {
      this.toasts.warning('Select the text and copy it by hand.');
    }
  }

  protected async revoke(d: DeviceView): Promise<void> {
    const ok = await this.dialogs.confirm({
      title: `Revoke ${d.name}?`,
      message:
        'The agent is refused at its next request. Its readings stay. A new device needs a new token.',
      confirmText: 'Revoke',
    });
    if (!ok) return;
    try {
      await firstValueFrom(this.api.revokeDevice(d.id));
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The device could not be revoked.'));
    }
  }

  // ---- tags ----

  protected async startEdit(t: TagView): Promise<void> {
    this.editing.set(t.id);
    this.form.set(toForm(t));
    if (!this.parts().length) {
      try {
        const list = await firstValueFrom(this.components.getList(this.assetId()));
        this.parts.set(
          (list ?? []).map((c) => ({
            id: c.id ?? '',
            label: [c.position, c.partNumber].filter((x) => !!x).join(' · '),
          })),
        );
      } catch {
        // The part is optional: the form still works without the list.
      }
    }
  }

  protected limitOf(key: LimitKey): string {
    return this.form()?.[key] ?? '';
  }

  protected setLimit(key: LimitKey, value: string): void {
    this.patch({ [key]: value });
  }

  protected patch(p: Partial<TagForm>): void {
    this.form.update((f) => (f ? { ...f, ...p } : f));
  }

  protected async saveTag(): Promise<void> {
    const id = this.editing();
    const f = this.form();
    if (!id || !f || this.formError()) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.updateTag(id, toUpdate(f)));
      this.editing.set(null);
      this.toasts.success('Saved.');
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The tag could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async deleteTag(t: TagView): Promise<void> {
    const ok = await this.dialogs.confirm({
      title: `Delete ${tagName(t)}?`,
      message:
        'Its readings go too. If the agent still reports it, it comes back as a new, unlabelled tag.',
      confirmText: 'Delete',
    });
    if (!ok) return;
    try {
      await firstValueFrom(this.api.deleteTag(t.id));
      if (this.charted() === t.id) this.charted.set(null);
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The tag could not be deleted.'));
    }
  }

  // ---- chart ----

  protected async chartTag(id: string): Promise<void> {
    this.charted.set(id);
    await this.loadSeries();
  }

  protected async setRange(id: RangeId): Promise<void> {
    this.range.set(id);
    await this.loadSeries();
  }

  private async loadSeries(): Promise<void> {
    const id = this.charted();
    if (!id) return;
    const to = new Date();
    const from = new Date(to.getTime() - rangeHours(this.range()) * 3_600_000);
    try {
      const rows = await firstValueFrom(
        this.api.getSeries({ tagId: id, fromUtc: from.toISOString(), toUtc: to.toISOString() }),
      );
      this.points.set(toPoints(rows ?? []));
    } catch (e) {
      this.points.set([]);
      this.toasts.error(readApiError(e, 'The chart could not be loaded.'));
    }
  }
}
