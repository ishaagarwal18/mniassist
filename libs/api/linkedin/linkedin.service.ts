import { RestService, Rest } from '@abp/ng.core';
import type { PagedResultDto } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

export enum LinkedInConnectionStatus {
  NotConnected = 0,
  Connected = 1,
  Expired = 2,
  Unauthorized = 3,
}

export enum LinkedInLeadStatus {
  Received = 0,
  Imported = 1,
  Rejected = 2,
  Duplicate = 3,
  Failed = 4,
}

export enum LinkedInLeadChannel {
  Webhook = 0,
  Sync = 1,
}

export enum LinkedInResponseStatus {
  None = 0,
  Started = 1,
  ManualFollowUp = 2,
}

export enum LinkedInReplyChannel {
  Email = 0,
  ManualTask = 1,
}

export enum LinkedInReplyOutcome {
  Sent = 0,
  Blocked = 1,
  ManualRequired = 2,
}

export enum LinkedInSyncKind {
  Incremental = 0,
  Historical = 1,
}

export interface LinkedInConnectionDto {
  status: LinkedInConnectionStatus;
  adAccountId?: string | null;
  accountName?: string | null;
  accessTokenExpiresUtc?: string | null;
  canRenewAutomatically: boolean;
  grantedScopes: string[];
  missingScopes: string[];
  lastCheckedUtc?: string | null;
  lastError?: string | null;
  appConfigured: boolean;
}

export interface LinkedInSettingsDto {
  syncEnabled: boolean;
  syncIntervalMinutes: number;
  lastSuccessUtc?: string | null;
  autoEmailEnabled: boolean;
  companyName?: string | null;
}

export interface UpdateLinkedInSettingsInput {
  syncEnabled: boolean;
  syncIntervalMinutes: number;
  autoEmailEnabled: boolean;
  companyName?: string | null;
}

export interface LinkedInJourneyDto {
  automationId?: string | null;
  name?: string | null;
  isActive: boolean;
  steps: string[];
}

export interface LinkedInLeadDto {
  id: string;
  creationTime: string;
  submittedUtc?: string | null;
  externalId: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  jobTitle?: string | null;
  city?: string | null;
  formName?: string | null;
  campaignId?: string | null;
  campaignName?: string | null;
  isTest: boolean;
  status: LinkedInLeadStatus;
  channel: LinkedInLeadChannel;
  error?: string | null;
  contactId?: string | null;
  enquiryId?: string | null;
  responseStatus: LinkedInResponseStatus;
}

export interface LinkedInAnswerDto {
  question: string;
  answer: string;
}

export interface LinkedInReplyDto {
  creationTime: string;
  channel: LinkedInReplyChannel;
  outcome: LinkedInReplyOutcome;
  detail?: string | null;
}

export interface LinkedInLeadDetailDto extends LinkedInLeadDto {
  answers: LinkedInAnswerDto[];
  replies: LinkedInReplyDto[];
}

export interface GetLinkedInLeadsInput {
  skipCount?: number;
  maxResultCount?: number;
  filter?: string;
  status?: LinkedInLeadStatus;
  responseStatus?: LinkedInResponseStatus;
  campaignId?: string;
  fromUtc?: string;
  toUtc?: string;
}

export interface LinkedInCountDto {
  label: string;
  count: number;
}

export interface LinkedInDashboardDto {
  total: number;
  last7Days: number;
  inCrm: number;
  addedToOpenEnquiry: number;
  rejected: number;
  failed: number;
  answered: number;
  needPerson: number;
  assigned: number;
  pendingFollowUps: number;
  byCampaign: LinkedInCountDto[];
  byDay: LinkedInCountDto[];
}

export interface LinkedInSyncRunDto {
  id: string;
  kind: LinkedInSyncKind;
  startedUtc: string;
  finishedUtc?: string | null;
  fetched: number;
  saved: number;
  duplicates: number;
  failed: number;
  succeeded: boolean;
  error?: string | null;
}

export interface LinkedInWebhookEventDto {
  id: string;
  creationTime: string;
  leadExternalId?: string | null;
  attempts: number;
  error?: string | null;
}

export interface LinkedInSyncOverviewDto {
  lastRun?: LinkedInSyncRunDto | null;
  lastSuccessUtc?: string | null;
  nextDueUtc?: string | null;
  runsTotal: number;
  fetchedTotal: number;
  savedTotal: number;
  duplicatesTotal: number;
  failedImportsTotal: number;
  failedRuns: number;
  failedEvents: number;
}

export interface LinkedInSyncResultDto {
  succeeded: boolean;
  fetched: number;
  saved: number;
  duplicates: number;
  failed: number;
  error?: string | null;
}

/** LinkedIn leads: the connection, settings, leads, dashboard, sync monitor and the ready-made response journey. Routes follow the API's naming and are checked by `scripts/check-proxy-routes.mjs`. */
@Injectable({ providedIn: 'root' })
export class LinkedInService {
  private readonly restService = inject(RestService);
  apiName = 'Default';

  private readonly base = '/api/auto-reach';

  getConnection = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInConnectionDto>(
      { method: 'GET', url: `${this.base}/linked-in-connection` },
      { apiName: this.apiName, ...config },
    );

  startConnect = (redirectUri: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, { authorizeUrl: string }>(
      { method: 'POST', url: `${this.base}/linked-in-connection/start`, params: { redirectUri } },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  completeConnect = (
    input: { code: string; state: string; redirectUri: string },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, LinkedInConnectionDto>(
      { method: 'POST', url: `${this.base}/linked-in-connection/complete`, body: input },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  checkConnection = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInConnectionDto>(
      { method: 'POST', url: `${this.base}/linked-in-connection/check` },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  disconnect = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      { method: 'POST', url: `${this.base}/linked-in-connection/disconnect` },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  getSettings = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInSettingsDto>(
      { method: 'GET', url: `${this.base}/linked-in-settings` },
      { apiName: this.apiName, ...config },
    );

  updateSettings = (input: UpdateLinkedInSettingsInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInSettingsDto>(
      { method: 'PUT', url: `${this.base}/linked-in-settings`, body: input },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  getJourney = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInJourneyDto>(
      { method: 'GET', url: `${this.base}/linked-in-journey` },
      { apiName: this.apiName, ...config },
    );

  createJourney = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInJourneyDto>(
      { method: 'POST', url: `${this.base}/linked-in-journey/ready-made`, body: {} },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  rebuildJourney = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInJourneyDto>(
      { method: 'POST', url: `${this.base}/linked-in-journey/rebuild` },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  getLeads = (input: GetLinkedInLeadsInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PagedResultDto<LinkedInLeadDto>>(
      { method: 'GET', url: `${this.base}/linked-in-lead`, params: input },
      { apiName: this.apiName, ...config },
    );

  getLead = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInLeadDetailDto>(
      { method: 'GET', url: `${this.base}/linked-in-lead/${id}` },
      { apiName: this.apiName, ...config },
    );

  getDashboard = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInDashboardDto>(
      { method: 'GET', url: `${this.base}/linked-in-lead/dashboard` },
      { apiName: this.apiName, ...config },
    );

  retryLead = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInLeadDto>(
      { method: 'POST', url: `${this.base}/linked-in-lead/${id}/retry` },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  getSyncOverview = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInSyncOverviewDto>(
      { method: 'GET', url: `${this.base}/linked-in-sync/overview` },
      { apiName: this.apiName, ...config },
    );

  getSyncRuns = (skipCount: number, maxResultCount: number, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PagedResultDto<LinkedInSyncRunDto>>(
      {
        method: 'GET',
        url: `${this.base}/linked-in-sync/runs`,
        params: { skipCount, maxResultCount },
      },
      { apiName: this.apiName, ...config },
    );

  getFailedEvents = (skipCount: number, maxResultCount: number, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PagedResultDto<LinkedInWebhookEventDto>>(
      {
        method: 'GET',
        url: `${this.base}/linked-in-sync/failed-events`,
        params: { skipCount, maxResultCount },
      },
      { apiName: this.apiName, ...config },
    );

  syncNow = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInSyncResultDto>(
      { method: 'POST', url: `${this.base}/linked-in-sync/sync-now` },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  syncHistory = (days: number, config?: Partial<Rest.Config>) =>
    this.restService.request<any, LinkedInSyncResultDto>(
      { method: 'POST', url: `${this.base}/linked-in-sync/sync-history`, params: { days } },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  retryFailedEvents = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, number>(
      { method: 'POST', url: `${this.base}/linked-in-sync/retry-failed-events` },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );
}
