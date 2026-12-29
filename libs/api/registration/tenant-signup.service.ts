import { RestService, Rest } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';
import { PlanEdition } from '../billing/plan-edition.enum';
import { SubscriptionPlan } from '../billing/subscription-plan.enum';

export interface TenantSignupDto {
  workspaceName: string;
  adminEmailAddress: string;
  adminPassword: string;
  adminDisplayName?: string;
  /** The human-verification token, when the signup page shows a captcha. */
  captchaToken?: string | null;
  /** The owner's mobile (M01-1); verified first when the platform requires it. */
  mobileNumber?: string | null;
  mobileVerificationId?: string | null;
  /** The plan chosen on the landing page; the trial starts on it. Starter when absent. */
  plan?: SubscriptionPlan | null;
  /** The edition's own sign-up: the trial starts on its published plan, ahead of `plan`. */
  edition?: PlanEdition | null;
  /** The campaign link that brought the visitor, when there was one. */
  attribution?: SignupAttributionDto | null;
}

export interface SignupAttributionDto {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  landingPage?: string;
  visitedAt?: string;
}

/** A published plan of an edition, as its pricing page shows it. */
export interface EditionPlanDto {
  name: string;
  description?: string | null;
  edition: PlanEdition;
  /** In paise, exclusive of GST. */
  monthlyFeeInPaise: number;
  includedAgentSeats: number;
  /** 2147483647 is unlimited. */
  channelLimit: number;
  /** 2147483647 is unlimited. */
  contactLimit: number;
  highlights: string[];
}

export interface SignupMobileCodeSentDto {
  verificationId: string;
  /** "+91 98•••••234" */
  sentTo: string;
}

export interface TenantSignupResultDto {
  tenantId: string;
  tenantName: string;
}

/** The anonymous "create a workspace" endpoint. */
@Injectable({ providedIn: 'root' })
export class TenantSignupService {
  private readonly rest = inject(RestService);

  register = (input: TenantSignupDto, config?: Partial<Rest.Config>) =>
    this.rest.request<TenantSignupDto, TenantSignupResultDto>(
      { method: 'POST', url: '/api/auto-reach/tenant-signup/register', body: input },
      { apiName: 'default', skipHandleError: true, ...config },
    );

  getEditionPlans = (edition: PlanEdition, config?: Partial<Rest.Config>) =>
    this.rest.request<void, EditionPlanDto[]>(
      { method: 'GET', url: `/api/auto-reach/tenant-signup/editions/${edition}/plans` },
      { apiName: 'default', skipHandleError: true, ...config },
    );

  getMobileVerification = (config?: Partial<Rest.Config>) =>
    this.rest.request<void, { required: boolean }>(
      { method: 'GET', url: '/api/auto-reach/tenant-signup/mobile-verification' },
      { apiName: 'default', skipHandleError: true, ...config },
    );

  sendMobileCode = (mobileNumber: string, config?: Partial<Rest.Config>) =>
    this.rest.request<{ mobileNumber: string }, SignupMobileCodeSentDto>(
      { method: 'POST', url: '/api/auto-reach/tenant-signup/mobile-code', body: { mobileNumber } },
      { apiName: 'default', skipHandleError: true, ...config },
    );

  verifyMobileCode = (verificationId: string, code: string, config?: Partial<Rest.Config>) =>
    this.rest.request<{ verificationId: string; code: string }, void>(
      {
        method: 'POST',
        url: '/api/auto-reach/tenant-signup/mobile-code/verify',
        body: { verificationId, code },
      },
      { apiName: 'default', skipHandleError: true, ...config },
    );
}
