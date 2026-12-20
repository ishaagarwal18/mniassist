import { Injectable, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom, forkJoin, map } from 'rxjs';
import {
  BreachSeverity,
  BreachState,
  ComplianceService as ComplianceApi,
  DataRequestKind,
  DataRequestState,
  RetainedDataClass,
} from '@autoreach/api/compliance';
import { settled } from '../util/resource';

export type ReqKind = 'access' | 'correction' | 'erasure' | 'consentWithdrawal';
export type ReqState = 'received' | 'inProgress' | 'fulfilled' | 'rejected';

export interface DpdpRequest {
  id: string;
  kind: ReqKind;
  state: ReqState;
  requester: string;
  contact?: string;
  receivedAt: string;
  daysRemaining: number;
  breached: boolean;
  /** Who is working on it. */
  assignedUserId?: string;
  /** A response file (the access export) is ready to download. */
  hasResponse: boolean;
}
export interface RetentionPolicy {
  id: string;
  dataClass: string;
  days: number;
  enabled: boolean;
  lastRun?: string;
  lastRows: number;
}
export type BreachStage = 'detected' | 'contained' | 'notified' | 'closed';
export interface Breach {
  id: string;
  title: string;
  severity: string;
  state: BreachStage;
  detectedAt: string;
  affected: number;
  description?: string;
  containedAt?: string;
  boardNotifiedAt?: string;
  principalsNotifiedAt?: string;
  closedAt?: string;
  remediationNotes?: string;
  /** 72 hours from detection: when the Data Protection Board should have been told. */
  boardDeadline?: string;
  boardOutstanding: boolean;
  principalsOutstanding: boolean;
  /** Negative once the Board deadline has passed. */
  hoursToBoardDeadline: number;
}

/** What "Log an incident" sends. */
export interface NewBreach {
  title: string;
  severity: BreachSeverity;
  /** ISO time it was found. Required: the API has no default, and the Board's 72-hour clock starts here. */
  detectedAt: string;
  affected: number;
  description?: string;
}
export interface Overview {
  openRequests: number;
  breachingSla: number;
  dueThisWeek: number;
  openBreaches: number;
  consentRecords: number;
  marketingConsent: number;
  utilityOnly: number;
  suppressed: number;
  lastRetentionRun?: string;
}

const KIND: Record<DataRequestKind, ReqKind> = {
  [DataRequestKind.Access]: 'access',
  [DataRequestKind.Correction]: 'correction',
  [DataRequestKind.Erasure]: 'erasure',
  [DataRequestKind.ConsentWithdrawal]: 'consentWithdrawal',
};
const STATE: Record<DataRequestState, ReqState> = {
  [DataRequestState.Received]: 'received',
  [DataRequestState.InProgress]: 'inProgress',
  [DataRequestState.Fulfilled]: 'fulfilled',
  [DataRequestState.Rejected]: 'rejected',
};
const CLASS: Record<RetainedDataClass, string> = {
  [RetainedDataClass.Conversations]: 'Conversations & messages',
  [RetainedDataClass.Media]: 'Media',
  [RetainedDataClass.RawWebhookPayloads]: 'Raw webhook payloads',
  [RetainedDataClass.Exports]: 'Exports',
  [RetainedDataClass.AuditLog]: 'Audit log',
  [RetainedDataClass.ConsentRecords]: 'Consent records',
  [RetainedDataClass.CallRecordings]: 'WhatsApp call recordings',
};
const SEV: Record<BreachSeverity, string> = {
  [BreachSeverity.Low]: 'low',
  [BreachSeverity.Medium]: 'medium',
  [BreachSeverity.High]: 'high',
  [BreachSeverity.Critical]: 'critical',
};
const BSTATE: Record<BreachState, BreachStage> = {
  [BreachState.Detected]: 'detected',
  [BreachState.Contained]: 'contained',
  [BreachState.Notified]: 'notified',
  [BreachState.Closed]: 'closed',
};

/** What a workspace sees while its figures load, or if they cannot be read: zeros, not samples. */
const EMPTY_DATA = {
  overview: {
    openRequests: 0,
    breachingSla: 0,
    dueThisWeek: 0,
    openBreaches: 0,
    consentRecords: 0,
    marketingConsent: 0,
    utilityOnly: 0,
    suppressed: 0,
  } as Overview,
  requests: [] as DpdpRequest[],
  requestTotal: 0,
  policies: [] as RetentionPolicy[],
  breaches: [] as Breach[],
};

@Injectable({ providedIn: 'root' })
export class ComplianceStore {
  private readonly api = inject(ComplianceApi);
  private readonly tick = signal(0);
  /** How many data-principal requests to show; "Show more" raises it a page at a time. */
  static readonly REQUEST_PAGE = 100;
  private readonly requestLimit = signal(ComplianceStore.REQUEST_PAGE);

  private readonly resource = rxResource({
    params: () => ({ tick: this.tick(), limit: this.requestLimit() }),
    stream: ({ params }) =>
      forkJoin({
        overview: this.api.getOverview(),
        requests: this.api.getRequests({ skipCount: 0, maxResultCount: params.limit }),
        policies: this.api.getRetentionPolicies(),
        breaches: this.api.getBreaches({ skipCount: 0, maxResultCount: 50 }),
      }).pipe(
        map((r) => ({
          overview: {
            // The API leaves out a count it has nothing for; a screen shows 0, never "undefined".
            openRequests: r.overview.openRequests ?? 0,
            breachingSla: r.overview.requestsBreachingSla ?? 0,
            dueThisWeek: r.overview.requestsDueThisWeek ?? 0,
            openBreaches: r.overview.openBreaches ?? 0,
            consentRecords: r.overview.consentRecordsHeld ?? 0,
            marketingConsent: r.overview.contactsWithMarketingConsent ?? 0,
            utilityOnly: r.overview.contactsUtilityOnly ?? 0,
            suppressed: r.overview.suppressedContacts ?? 0,
            lastRetentionRun: r.overview.lastRetentionRunUtc,
          } as Overview,
          requests: (r.requests.items ?? []).map(
            (d) =>
              ({
                id: d.id!,
                kind: d.kind != null ? KIND[d.kind] : KIND[0],
                state: d.state != null ? STATE[d.state] : STATE[0],
                requester: d.requesterIdentifier,
                contact: d.contactDisplayName,
                receivedAt: d.receivedAtUtc,
                daysRemaining: d.daysRemaining,
                breached: d.isBreached,
                assignedUserId: d.assignedUserId ?? undefined,
                hasResponse: !!d.responseBlobRef,
              }) as DpdpRequest,
          ),
          requestTotal: r.requests.totalCount ?? (r.requests.items ?? []).length,
          policies: (r.policies.items ?? []).map(
            (p) =>
              ({
                id: p.id!,
                dataClass: p.dataClass != null ? CLASS[p.dataClass] : CLASS[0],
                days: p.retentionDays,
                enabled: p.isEnabled,
                lastRun: p.lastPurgeAtUtc,
                lastRows: p.lastPurgedRowCount,
              }) as RetentionPolicy,
          ),
          breaches: (r.breaches.items ?? []).map(
            (b) =>
              ({
                id: b.id!,
                title: b.title,
                severity: b.severity != null ? SEV[b.severity] : SEV[0],
                state: b.state != null ? BSTATE[b.state] : BSTATE[0],
                detectedAt: b.detectedAtUtc,
                affected: b.affectedPrincipalCount ?? 0,
                description: b.description ?? undefined,
                containedAt: b.containedAtUtc ?? undefined,
                boardNotifiedAt: b.boardNotifiedAtUtc ?? undefined,
                principalsNotifiedAt: b.principalsNotifiedAtUtc ?? undefined,
                closedAt: b.closedAtUtc ?? undefined,
                remediationNotes: b.remediationNotes ?? undefined,
                boardDeadline: b.boardNotificationDeadlineUtc,
                boardOutstanding: b.boardNotificationOutstanding ?? false,
                principalsOutstanding: b.principalsNotificationOutstanding ?? false,
                hoursToBoardDeadline: b.hoursToBoardDeadline ?? 0,
              }) as Breach,
          ),
        })),
      ),
    defaultValue: EMPTY_DATA,
  });

  private readonly data = computed(() => settled(this.resource, EMPTY_DATA));

  readonly loading = computed(() => this.resource.isLoading());
  /** The register could not be read; the page says so rather than showing zeros as fact. */
  readonly failed = computed(() => this.resource.error() != null);
  readonly overview = computed(() => this.data().overview);
  readonly requests = computed(() => this.data().requests);
  /** Every request on the register, of which `requests()` holds the newest. */
  readonly requestTotal = computed(() => this.data().requestTotal);

  showMoreRequests(): void {
    this.requestLimit.update((n) => n + ComplianceStore.REQUEST_PAGE);
  }
  readonly policies = computed(() => this.data().policies);
  readonly breaches = computed(() => this.data().breaches);

  private reload(): void {
    this.tick.update((n) => n + 1);
  }

  async fulfil(id: string, notes?: string): Promise<void> {
    await firstValueFrom(this.api.fulfilRequest(id, { notes }));
    this.reload();
  }
  async assign(id: string, userId: string): Promise<void> {
    await firstValueFrom(this.api.assignRequest(id, userId, { skipHandleError: true }));
    this.reload();
  }
  /** The response file sent to the requester (the access export), as a Blob to save. */
  downloadResponse(id: string): Promise<Blob> {
    return firstValueFrom(this.api.downloadResponse(id, { skipHandleError: true }));
  }
  async reject(id: string, reason: string): Promise<void> {
    await firstValueFrom(this.api.rejectRequest(id, { reason }));
    this.reload();
  }
  async setPolicy(id: string, days: number, enabled: boolean): Promise<void> {
    await firstValueFrom(
      this.api.updateRetentionPolicy(id, { retentionDays: days, isEnabled: enabled }),
    );
    this.reload();
  }

  /** Records a personal-data breach; the 72-hour clock for telling the Board starts at its detection time. */
  async logBreach(input: NewBreach): Promise<void> {
    await firstValueFrom(
      this.api.createBreach({
        title: input.title.trim(),
        severity: input.severity,
        detectedAtUtc: input.detectedAt,
        affectedPrincipalCount: Math.max(0, Math.floor(input.affected || 0)),
        description: input.description?.trim() || null,
      }),
    );
    this.reload();
  }
  /** The leak is stopped (password changed, access removed, device wiped…). */
  async containBreach(id: string): Promise<void> {
    await firstValueFrom(this.api.containBreach(id));
    this.reload();
  }
  /** The Data Protection Board and/or the affected people have been told. */
  async recordBreachNotification(
    id: string,
    who: { board?: boolean; principals?: boolean },
  ): Promise<void> {
    await firstValueFrom(
      this.api.recordBreachNotification(id, {
        boardNotified: !!who.board,
        principalsNotified: !!who.principals,
      }),
    );
    this.reload();
  }
  async closeBreach(id: string, remediationNotes: string): Promise<void> {
    await firstValueFrom(this.api.closeBreach(id, remediationNotes.trim()));
    this.reload();
  }

  async logRequest(kind: DataRequestKind, requesterIdentifier: string): Promise<void> {
    await firstValueFrom(
      this.api.createRequest({ kind, requesterIdentifier: requesterIdentifier.trim() }),
    );
    this.reload();
  }
}
