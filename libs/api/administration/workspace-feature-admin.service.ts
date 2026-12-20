import type {
  ApplyChannelProfileInput,
  EmailLimitDto,
  SetEmailLimitInput,
  ChannelProfileDto,
  SetWorkspaceFeatureSwitchInput,
  WorkspaceFeatureSwitchDto,
  WorkspaceFeatureSwitchResultDto,
  WorkspaceFeatureUsageDto,
} from './models';
import { RestService, Rest } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

/** The host's off switches for one workspace (plan features and areas), with a usage preview. Host only. */
@Injectable({
  providedIn: 'root',
})
export class WorkspaceFeatureAdminService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  get = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, WorkspaceFeatureSwitchDto[]>(
      {
        method: 'GET',
        url: `/api/auto-reach/workspace-feature-admin/${id}`,
      },
      { apiName: this.apiName, ...config },
    );

  setSwitch = (id: string, input: SetWorkspaceFeatureSwitchInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, WorkspaceFeatureSwitchResultDto>(
      {
        method: 'POST',
        url: `/api/auto-reach/workspace-feature-admin/${id}/set-switch`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getProfiles = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, ChannelProfileDto[]>(
      {
        method: 'GET',
        url: '/api/auto-reach/workspace-feature-admin/profiles',
      },
      { apiName: this.apiName, ...config },
    );

  applyProfile = (id: string, input: ApplyChannelProfileInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, WorkspaceFeatureSwitchResultDto>(
      {
        method: 'POST',
        url: `/api/auto-reach/workspace-feature-admin/${id}/apply-profile`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getEmailLimit = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, EmailLimitDto>(
      { method: 'GET', url: `/api/auto-reach/workspace-feature-admin/${id}/email-limit` },
      { apiName: this.apiName, ...config },
    );

  setEmailLimit = (id: string, input: SetEmailLimitInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, EmailLimitDto>(
      {
        method: 'POST',
        url: `/api/auto-reach/workspace-feature-admin/${id}/set-email-limit`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getUsage = (id: string, feature: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, WorkspaceFeatureUsageDto>(
      {
        method: 'GET',
        url: `/api/auto-reach/workspace-feature-admin/${id}/usage`,
        params: { feature },
      },
      { apiName: this.apiName, ...config },
    );
}
