import { ChannelKind } from '@autoreach/api/channels/channel-kind.enum';
import { switchOfChannel } from '@autoreach/core/util/channel-switch';
import { Injectable, effect, inject, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { catchError, filter, firstValueFrom, of, timeout } from 'rxjs';
import {
  BillingService,
  PlanEdition,
  PlanUsageDto,
  SubscriptionPlan,
} from '@autoreach/api/billing';
import { CurrentUserService } from './current-user.service';

/** Features unlocked by subscription tiers according to Table 13.4 & SubscriptionPlanCatalog */
/** Switches whose plan must also include them (lower-case names). */
const PLAN_BOUND: ReadonlySet<string> = new Set(['whatsappcalls']);

export const DEFAULT_PLAN_FEATURES: Record<SubscriptionPlan, readonly string[]> = {
  [SubscriptionPlan.Starter]: [],
  [SubscriptionPlan.Growth]: [
    'AutomationBuilder',
    'WhatsAppCalls',
    'Flows',
    'DocumentLibrary',
    'FullAnalytics',
    'ClickToWhatsAppAttribution',
    'SalesAndPurchasing',
  ],
  [SubscriptionPlan.Pro]: [
    'AutomationBuilder',
    'WhatsAppCalls',
    'Flows',
    'DocumentLibrary',
    'FullAnalytics',
    'ClickToWhatsAppAttribution',
    'PipelineCrm',
    'InstalledBase',
    'PublicApi',
    'Connectors',
    'Payments',
    'Helpdesk',
    'AiAssistant',
    'Voice',
    'Sms',
    'Email',
    'RenewalDesk',
    'ErpSync',
    'SalesAndPurchasing',
    'Manufacturing',
    'Finance',
    'FieldService',
    'OemPricing',
    'ProjectBilling',
  ],
  [SubscriptionPlan.Enterprise]: [
    'AutomationBuilder',
    'WhatsAppCalls',
    'Flows',
    'DocumentLibrary',
    'FullAnalytics',
    'ClickToWhatsAppAttribution',
    'PipelineCrm',
    'InstalledBase',
    'PublicApi',
    'Connectors',
    'Payments',
    'Helpdesk',
    'AiAssistant',
    'Voice',
    'Sms',
    'Email',
    'RenewalDesk',
    'ErpSync',
    'Sso',
    'OemNetwork',
    'SalesAndPurchasing',
    'Manufacturing',
    'Finance',
    'FieldService',
    'Partners',
    'OemPricing',
    'ProjectBilling',
  ],
};

@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly billingApi = inject(BillingService);
  private readonly account = inject(CurrentUserService);

  /** Active plan for the workspace */
  readonly plan = signal<SubscriptionPlan>(SubscriptionPlan.Starter);

  /** Who the workspace's plan is made for; General for the original plan ladder. */
  readonly edition = signal<PlanEdition>(PlanEdition.General);

  /** Normalized set of unlocked feature names (lowercase) */
  readonly features = signal<ReadonlySet<string>>(
    new Set(DEFAULT_PLAN_FEATURES[SubscriptionPlan.Starter].map((f) => f.toLowerCase())),
  );

  /** Names the host switched off for this workspace (lowercase); empty for the host itself. */
  readonly switchedOff = signal<ReadonlySet<string>>(new Set());

  readonly loading = signal<boolean>(false);
  /** True once the plan answer has arrived (or failed) for the signed-in account, so the host's switches can be trusted. */
  readonly loaded = signal<boolean>(false);
  private readonly loaded$ = toObservable(this.loaded);
  private requestVersion = 0;

  constructor() {
    // Refresh plan usage whenever the user or tenant changes
    effect(() => {
      const isAuth = this.account.isAuthenticated();
      const isHostAdmin = this.account.isHostAdmin();
      this.account.tenantId();
      const version = ++this.requestVersion;

      if (isAuth) {
        if (isHostAdmin) {
          this.setHostPlan();
        } else {
          void this.refresh(version);
        }
      } else {
        this.resetPlan();
      }
    });
  }

  private setHostPlan(): void {
    this.plan.set(SubscriptionPlan.Enterprise);
    this.edition.set(PlanEdition.General);
    const all = Object.values(DEFAULT_PLAN_FEATURES).flatMap((arr) => arr);
    this.features.set(new Set(all.map((f) => f.toLowerCase())));
    this.switchedOff.set(new Set());
    this.loaded.set(true);
  }

  private resetPlan(): void {
    this.plan.set(SubscriptionPlan.Starter);
    this.edition.set(PlanEdition.General);
    this.features.set(new Set());
    this.switchedOff.set(new Set());
    this.loading.set(false);
    this.loaded.set(false);
  }

  /** Reloads plan limits and unlocked features from the server */
  async refresh(version = ++this.requestVersion): Promise<void> {
    if (this.account.isHostAdmin()) {
      this.setHostPlan();
      return;
    }

    if (!this.account.isAuthenticated()) {
      this.resetPlan();
      return;
    }

    this.loading.set(true);
    try {
      const usage = await firstValueFrom(
        this.billingApi.getPlanUsage().pipe(
          catchError((err) => {
            console.warn('[PlanService] Failed to load plan usage, falling back to Starter:', err);
            return of({ plan: SubscriptionPlan.Starter, features: [] } as PlanUsageDto);
          }),
        ),
      );
      if (version !== this.requestVersion || !this.account.isAuthenticated()) return;
      const resolvedPlan = (usage.plan as SubscriptionPlan) ?? SubscriptionPlan.Starter;
      this.plan.set(resolvedPlan);
      this.edition.set(usage.edition ?? PlanEdition.General);
      const featureList = usage.features ?? DEFAULT_PLAN_FEATURES[resolvedPlan] ?? [];
      this.features.set(new Set(featureList.map((f) => f.toLowerCase())));
      this.switchedOff.set(new Set((usage.disabledFeatures ?? []).map((f) => f.toLowerCase())));
    } catch {
      // Keep the existing plan if an explicitly requested refresh fails.
    } finally {
      if (version === this.requestVersion) {
        this.loading.set(false);
        this.loaded.set(true);
      }
    }
  }

  /**
   * Resolves once the plan answer is in. A route guard waits on this so a switched-off screen cannot open on a fresh page load,
   * before the answer that says it is off has arrived. Starts the request itself when the sign-in has only just completed.
   */
  async whenLoaded(): Promise<void> {
    if (this.loaded() || !this.account.isAuthenticated() || this.account.isHostAdmin()) return;
    // The sign-in's own request may already be on its way, or may be replaced by a newer one when the tenant settles: ask once if
    // nothing is running, then wait until some request has landed. Never hold a page for long on a slow answer.
    if (!this.loading()) void this.refresh();
    await firstValueFrom(
      this.loaded$.pipe(filter(Boolean), timeout({ first: 8000, with: () => of(true) })),
    );
  }

  /**
   * Checks whether the current workspace meets the minimum subscription plan.
   */
  hasPlan(minPlan: SubscriptionPlan | undefined | null): boolean {
    if (minPlan == null) return true;
    if (this.account.isHostAdmin()) return true;
    return this.plan() >= minPlan;
  }

  /**
   * Checks whether a specific feature is included in the workspace plan or enabled via add-on.
   */
  hasFeature(featureName: string | undefined | null): boolean {
    if (!featureName) return true;
    if (this.account.isHostAdmin()) return true;
    return this.features().has(featureName.trim().toLowerCase());
  }

  /** Whether the host has this channel switched on for the workspace. */
  channelOn(kind: ChannelKind): boolean {
    return !this.isSwitchedOff(switchOfChannel(kind));
  }

  /** Whether the host switched this feature or area off for the workspace. The host itself is never switched off. */
  isSwitchedOff(name: string | undefined | null): boolean {
    if (!name || this.account.isHostAdmin()) return false;
    const key = name.trim().toLowerCase();
    // WhatsApp calls are a plan feature (Growth and above) as well as a host switch: a plan without it reads as switched off.
    if (PLAN_BOUND.has(key) && this.loaded() && !this.hasFeature(name)) return true;
    return this.switchedOff().has(key);
  }
}
