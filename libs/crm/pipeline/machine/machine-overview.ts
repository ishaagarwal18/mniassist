import { PermissionService } from '@abp/ng.core';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AssetTwinService } from '@autoreach/api/pipeline/asset-twin.service';
import type { AssetHealthSettingsDto } from '@autoreach/api/pipeline/models';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArBanner, ArButton, ArChip, ArState } from '@autoreach/ui';
import {
  actionHint,
  actionLabel,
  actionTarget,
  bandColor,
  bandLabel,
  bandTone,
  dateStatus,
  dateTone,
  DIAL_RADIUS,
  dialDash,
  signalText,
  toOverview,
  topDeductions,
  weightsProblem,
  WEIGHT_FIELDS,
  type OverviewAction,
  type OverviewView,
} from './machine-overview.logic';

/**
 * The machine's overview: a health score with the three things that cost it most points, the top next actions (each opens a flow
 * that already exists), and the dates that matter. The score is worked out fresh each time the tab opens.
 */
@Component({
  selector: 'ar-machine-overview',
  imports: [ArButton, ArBanner, ArChip, ArState, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './machine-overview.html',
  styleUrl: './machine-overview.scss',
})
export class ArMachineOverview {
  readonly assetId = input.required<string>();
  /** The customer contact of the machine, so "plan a migration" opens the radar on this customer. */
  readonly contactId = input<string | null>(null);
  /** The page switches to its Parts tab when an action is about the parts list. */
  readonly openParts = output<void>();
  /** The page switches to its Live tab when an action is about a live reading. */
  readonly openLive = output<void>();

  private readonly api = inject(AssetTwinService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly permissions = inject(PermissionService);

  protected readonly canSettings = grantedPolicy(
    'AutoReach.InstalledBase.Twin.Settings',
    this.permissions,
  );

  protected readonly dialRadius = DIAL_RADIUS;
  protected readonly dialDash = dialDash;
  protected readonly bandLabel = bandLabel;
  protected readonly bandTone = bandTone;
  protected readonly bandColor = bandColor;
  protected readonly signalText = signalText;
  protected readonly actionLabel = actionLabel;
  protected readonly actionHint = actionHint;
  protected readonly dateStatus = dateStatus;
  protected readonly dateTone = dateTone;
  protected readonly weightFields = WEIGHT_FIELDS;

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly view = signal<OverviewView | null>(null);

  protected readonly deductions = computed(() => topDeductions(this.view()?.deductions ?? []));
  protected readonly actions = computed(() => (this.view()?.actions ?? []).slice(0, 3));

  protected readonly weightsOpen = signal(false);
  protected readonly weights = signal<AssetHealthSettingsDto | null>(null);
  protected readonly weightsError = computed(() => {
    const w = this.weights();
    return w ? weightsProblem(w) : null;
  });

  constructor() {
    effect(() => {
      this.assetId();
      void this.load(false);
    });
  }

  protected async load(recompute: boolean): Promise<void> {
    this.loading.set(!this.view() || !recompute);
    this.error.set(null);
    try {
      const input = { assetId: this.assetId() };
      const dto = await firstValueFrom(
        recompute ? this.api.recomputeHealth(input) : this.api.get(input),
      );
      this.view.set(toOverview(dto));
    } catch (e) {
      this.error.set(readApiError(e, 'The overview could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected go(action: OverviewAction): void {
    const target = actionTarget(action, this.contactId());
    if (target.type === 'parts') {
      this.openParts.emit();
      return;
    }
    if (target.type === 'live') {
      this.openLive.emit();
      return;
    }
    void this.router.navigate([target.url], { queryParams: target.query });
  }

  protected async toggleWeights(): Promise<void> {
    if (this.weightsOpen()) {
      this.weightsOpen.set(false);
      return;
    }
    try {
      this.weights.set(await firstValueFrom(this.api.getHealthSettings()));
      this.weightsOpen.set(true);
    } catch (e) {
      this.toasts.error(readApiError(e, 'The health weights could not be loaded.'));
    }
  }

  protected weightOf(key: keyof AssetHealthSettingsDto): number {
    return (this.weights()?.[key] as number | undefined) ?? 0;
  }

  protected setWeight(key: keyof AssetHealthSettingsDto, value: string): void {
    this.weights.update((w) => (w ? { ...w, [key]: value === '' ? NaN : Number(value) } : w));
  }

  protected async saveWeights(): Promise<void> {
    const w = this.weights();
    if (!w || weightsProblem(w)) return;
    this.busy.set(true);
    try {
      this.weights.set(await firstValueFrom(this.api.setHealthSettings(w)));
      this.toasts.success('Health weights saved.');
      this.weightsOpen.set(false);
      await this.load(true);
    } catch (e) {
      this.toasts.error(readApiError(e, 'The health weights could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }
}
