import { RestService, Rest } from '@abp/ng.core';
import type { ListResultDto, PagedResultDto } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

export enum GoogleAdsLeadSource {
  LeadForm = 0,
  WebsiteForm = 1,
}

export enum GoogleAdsLeadStatus {
  Received = 0,
  Imported = 1,
  Rejected = 2,
  Duplicate = 3,
  Failed = 4,
}

export enum GoogleAdsQualification {
  Pending = 0,
  Qualified = 1,
  NotQualified = 2,
}

export enum GoogleAdsResponseStatus {
  None = 0,
  Started = 1,
  Completed = 2,
  Skipped = 3,
}

export interface GoogleAdsConnectionDto {
  id: string;
  name: string;
  source: GoogleAdsLeadSource;
  webhookPath: string;
  formId?: string | null;
  campaignId?: string | null;
  allowedOrigins?: string | null;
  isEnabled: boolean;
  lastDeliveryUtc?: string | null;
  deliveryCount: number;
  lastError?: string | null;
}

/** Returned once, when a connection is made or its secret is replaced. */
export interface GoogleAdsConnectionSecretDto extends GoogleAdsConnectionDto {
  secret?: string | null;
}

export interface CreateGoogleAdsConnectionInput {
  name: string;
  source: GoogleAdsLeadSource;
  formId?: string | null;
  campaignId?: string | null;
  allowedOrigins?: string | null;
}

export interface UpdateGoogleAdsConnectionInput {
  name: string;
  formId?: string | null;
  campaignId?: string | null;
  allowedOrigins?: string | null;
  isEnabled: boolean;
}

export interface GoogleAdsSettingsDto {
  autoResponseEnabled: boolean;
  smsFallbackMinutes: number;
  callEnabled: boolean;
  quietStartMinute?: number | null;
  quietEndMinute?: number | null;
  utcOffsetMinutes: number;
  requirePhone: boolean;
  allowedCities?: string | null;
  excludedKeywords?: string | null;
  companyName?: string | null;
  consentEmail: boolean;
  consentWhatsApp: boolean;
  consentSms: boolean;
  consentCall: boolean;
  consentWording?: string | null;
  whatsAppTemplateId?: string | null;
  smsTemplateId?: string | null;
  callPurpose?: string | null;
  callDelayMinutes: number;
}

export type UpdateGoogleAdsSettingsInput = GoogleAdsSettingsDto;

export interface GoogleAdsLeadDto {
  id: string;
  creationTime: string;
  source: GoogleAdsLeadSource;
  externalId: string;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  company?: string | null;
  city?: string | null;
  message?: string | null;
  campaignId?: string | null;
  formId?: string | null;
  hasClickId: boolean;
  isTest: boolean;
  status: GoogleAdsLeadStatus;
  error?: string | null;
  qualification: GoogleAdsQualification;
  qualificationReasons?: string | null;
  contactId?: string | null;
  enquiryId?: string | null;
  responseStatus: GoogleAdsResponseStatus;
}

export interface GetGoogleAdsLeadsInput {
  skipCount?: number;
  maxResultCount?: number;
  filter?: string;
  status?: GoogleAdsLeadStatus;
}

export interface GoogleAdsJourneyDto {
  automationId?: string | null;
  name?: string | null;
  isActive: boolean;
  /** The steps the current settings call for, in order, in words. */
  steps: string[];
}

/** Google Ads leads: connections, settings, the lead list and the ready-made response journey. Routes follow the API's naming and are checked by `scripts/check-proxy-routes.mjs`. */
@Injectable({ providedIn: 'root' })
export class GoogleAdsService {
  private readonly restService = inject(RestService);
  apiName = 'Default';

  private readonly base = '/api/auto-reach';

  getConnections = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, ListResultDto<GoogleAdsConnectionDto>>(
      { method: 'GET', url: `${this.base}/google-ads-connection` },
      { apiName: this.apiName, ...config },
    );

  createConnection = (input: CreateGoogleAdsConnectionInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, GoogleAdsConnectionSecretDto>(
      { method: 'POST', url: `${this.base}/google-ads-connection`, body: input },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  updateConnection = (
    id: string,
    input: UpdateGoogleAdsConnectionInput,
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, GoogleAdsConnectionDto>(
      { method: 'PUT', url: `${this.base}/google-ads-connection/${id}`, body: input },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  rotateSecret = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, GoogleAdsConnectionSecretDto>(
      { method: 'POST', url: `${this.base}/google-ads-connection/${id}/rotate-secret` },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  deleteConnection = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      { method: 'DELETE', url: `${this.base}/google-ads-connection/${id}` },
      { apiName: this.apiName, ...config },
    );

  getSettings = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, GoogleAdsSettingsDto>(
      { method: 'GET', url: `${this.base}/google-ads-settings` },
      { apiName: this.apiName, ...config },
    );

  updateSettings = (input: UpdateGoogleAdsSettingsInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, GoogleAdsSettingsDto>(
      { method: 'PUT', url: `${this.base}/google-ads-settings`, body: input },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  getLeads = (input: GetGoogleAdsLeadsInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PagedResultDto<GoogleAdsLeadDto>>(
      { method: 'GET', url: `${this.base}/google-ads-lead`, params: input },
      { apiName: this.apiName, ...config },
    );

  retryLead = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, GoogleAdsLeadDto>(
      { method: 'POST', url: `${this.base}/google-ads-lead/${id}/retry` },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  getJourney = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, GoogleAdsJourneyDto>(
      { method: 'GET', url: `${this.base}/google-ads-journey` },
      { apiName: this.apiName, ...config },
    );

  rebuildJourney = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, GoogleAdsJourneyDto>(
      { method: 'POST', url: `${this.base}/google-ads-journey/rebuild` },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );

  createJourney = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, GoogleAdsJourneyDto>(
      { method: 'POST', url: `${this.base}/google-ads-journey/ready-made`, body: {} },
      { apiName: this.apiName, skipHandleError: true, ...config },
    );
}
