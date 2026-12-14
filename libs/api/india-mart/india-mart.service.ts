import { RestService, Rest } from '@abp/ng.core';
import type { ListResultDto, PagedResultDto } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

export enum IndiaMartLeadStatus {
  Received = 0,
  Imported = 1,
  Failed = 2,
}

export enum IndiaMartReplyStatus {
  None = 0,
  PendingApproval = 1,
  Ready = 2,
  Sent = 3,
  Failed = 4,
  Skipped = 5,
}

export enum IndiaMartReplyChannel {
  WhatsApp = 0,
  Email = 1,
}

export enum IndiaMartReplyOutcome {
  Sent = 0,
  Failed = 1,
  Blocked = 2,
}

export enum IndiaMartReplyMode {
  Template = 0,
  AiDraft = 1,
}

export enum IndiaMartDraftSource {
  None = 0,
  Template = 1,
  Ai = 2,
  AiFallback = 3,
}

export interface IndiaMartSettingsDto {
  hasApiKey: boolean;
  baseUrl?: string | null;
  syncEnabled: boolean;
  syncIntervalMinutes: number;
  initialSyncFromUtc?: string | null;
  maxRetries: number;
  autoReplyEnabled: boolean;
  requireApproval: boolean;
  replyDelayMinutes: number;
  maxRepliesPerLead: number;
  workStartMinute?: number | null;
  workEndMinute?: number | null;
  utcOffsetMinutes: number;
  excludedKeywords?: string | null;
  replyChannelId?: string | null;
  whatsAppTemplateId?: string | null;
  replyByEmail: boolean;
  emailSubject?: string | null;
  replyBody?: string | null;
  companyName?: string | null;
  replyMode: IndiaMartReplyMode;
  aiGuidance?: string | null;
  syncedThroughUtc?: string | null;
  lastSuccessUtc?: string | null;
  lastFailureUtc?: string | null;
  lastError?: string | null;
  nextSyncUtc?: string | null;
  clientAvailable: boolean;
}

export interface UpdateIndiaMartSettingsInput {
  apiKey?: string | null;
  clearApiKey?: boolean;
  baseUrl?: string | null;
  syncEnabled: boolean;
  syncIntervalMinutes: number;
  initialSyncFromUtc?: string | null;
  maxRetries: number;
  autoReplyEnabled: boolean;
  requireApproval: boolean;
  replyDelayMinutes: number;
  maxRepliesPerLead: number;
  workStartMinute?: number | null;
  workEndMinute?: number | null;
  utcOffsetMinutes: number;
  excludedKeywords?: string | null;
  replyChannelId?: string | null;
  whatsAppTemplateId?: string | null;
  replyByEmail: boolean;
  emailSubject?: string | null;
  replyBody?: string | null;
  companyName?: string | null;
  replyMode: IndiaMartReplyMode;
  aiGuidance?: string | null;
}

export interface IndiaMartSummaryDto {
  total: number;
  new: number;
  replied: number;
  pendingReplies: number;
  awaitingApproval: number;
  failedReplies: number;
  failedImports: number;
  converted: number;
  followUpRequired: number;
  repliesSent: number;
  lastRunFetched: number;
  lastRunSaved: number;
  lastRunDuplicates: number;
}

export interface IndiaMartSyncRunDto {
  id: string;
  startedAtUtc: string;
  finishedAtUtc?: string | null;
  succeeded: boolean;
  fetched: number;
  saved: number;
  duplicates: number;
  failed: number;
  error?: string | null;
  manual: boolean;
}

export interface IndiaMartLeadDto {
  id: string;
  externalId: string;
  enquiredAtUtc?: string | null;
  creationTime: string;
  buyerName?: string | null;
  mobile?: string | null;
  email?: string | null;
  company?: string | null;
  product?: string | null;
  message?: string | null;
  city?: string | null;
  status: IndiaMartLeadStatus;
  replyStatus: IndiaMartReplyStatus;
  replyError?: string | null;
  error?: string | null;
  contactId?: string | null;
  enquiryId?: string | null;
  followUpDueUtc?: string | null;
  followUpDoneUtc?: string | null;
  converted: boolean;
}

export interface IndiaMartReplyDto {
  id: string;
  creationTime: string;
  channel: IndiaMartReplyChannel;
  outcome: IndiaMartReplyOutcome;
  body: string;
  detail?: string | null;
}

export interface IndiaMartLeadDetailDto extends IndiaMartLeadDto {
  quantity?: string | null;
  state?: string | null;
  country?: string | null;
  notes?: string | null;
  replyAttempts: number;
  replies: IndiaMartReplyDto[];
  draftReply?: string | null;
  draftSource: IndiaMartDraftSource;
  draftNote?: string | null;
}

export interface GetIndiaMartLeadsInput {
  skipCount?: number;
  maxResultCount?: number;
  filter?: string;
  status?: IndiaMartLeadStatus;
  replyStatus?: IndiaMartReplyStatus;
  followUpRequired?: boolean;
}

/** IndiaMART buyer enquiries. Routes are by ABP convention and are checked by `scripts/check-proxy-routes.mjs` once the API has been refreshed. */
@Injectable({ providedIn: 'root' })
export class IndiaMartService {
  private readonly restService = inject(RestService);
  apiName = 'Default';

  private readonly base = '/api/auto-reach/india-mart';

  getSettings = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, IndiaMartSettingsDto>(
      { method: 'GET', url: `${this.base}/settings` },
      { apiName: this.apiName, ...config },
    );

  updateSettings = (input: UpdateIndiaMartSettingsInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, IndiaMartSettingsDto>(
      { method: 'PUT', url: `${this.base}/settings`, body: input },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  syncNow = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, IndiaMartSyncRunDto>(
      { method: 'POST', url: `${this.base}/sync-now` },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  getSummary = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, IndiaMartSummaryDto>(
      { method: 'GET', url: `${this.base}/summary` },
      { apiName: this.apiName, ...config },
    );

  getSyncRuns = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, ListResultDto<IndiaMartSyncRunDto>>(
      { method: 'GET', url: `${this.base}/sync-runs` },
      { apiName: this.apiName, ...config },
    );

  getLeads = (input: GetIndiaMartLeadsInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PagedResultDto<IndiaMartLeadDto>>(
      { method: 'GET', url: `${this.base}/leads`, params: input },
      { apiName: this.apiName, ...config },
    );

  getLead = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, IndiaMartLeadDetailDto>(
      { method: 'GET', url: `${this.base}/${id}/lead` },
      { apiName: this.apiName, ...config },
    );

  approveReply = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, IndiaMartLeadDto>(
      { method: 'POST', url: `${this.base}/${id}/approve-reply` },
      { apiName: this.apiName, ...config },
    );

  skipReply = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, IndiaMartLeadDto>(
      { method: 'POST', url: `${this.base}/${id}/skip-reply` },
      { apiName: this.apiName, ...config },
    );

  regenerateDraft = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, IndiaMartLeadDetailDto>(
      { method: 'POST', url: `${this.base}/${id}/regenerate-draft` },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  retryReply = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, IndiaMartLeadDto>(
      { method: 'POST', url: `${this.base}/${id}/retry-reply` },
      { apiName: this.apiName, ...config },
    );

  sendManualReply = (
    id: string,
    input: { body: string; subject?: string | null },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, IndiaMartLeadDetailDto>(
      { method: 'POST', url: `${this.base}/${id}/send-manual-reply`, body: input },
      { apiName: this.apiName, ...config },
    );

  retryImport = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, IndiaMartLeadDto>(
      { method: 'POST', url: `${this.base}/${id}/retry-import` },
      { apiName: this.apiName, ...config },
    );

  updateNotes = (id: string, notes: string | null, config?: Partial<Rest.Config>) =>
    this.restService.request<any, IndiaMartLeadDto>(
      { method: 'PUT', url: `${this.base}/${id}/notes`, body: { notes } },
      { apiName: this.apiName, ...config },
    );

  completeFollowUp = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, IndiaMartLeadDto>(
      { method: 'POST', url: `${this.base}/${id}/complete-follow-up` },
      { apiName: this.apiName, ...config },
    );
}
