import { Injectable, inject } from '@angular/core';
import { RestService, Rest } from '@abp/ng.core';

export const API_CUSTOMER_ONBOARDING_TERMS_VERSION = 'api-onboarding-v1';

export enum ApiCustomerNumberSource {
  NewNumber = 0,
  ExistingCloudApi = 1,
  WhatsAppBusinessApp = 2,
  OtherProvider = 3,
}

export interface SubmitApiCustomerOnboardingInput {
  businessName: string;
  contactName: string;
  email: string;
  countryCode: string;
  useCase: string;
  expectedMonthlyVolume: string;
  numberSource: ApiCustomerNumberSource;
  existingProviderName?: string;
  phoneNumber?: string;
  termsVersion: string;
  captchaToken?: string | null;
  acceptTerms: boolean;
}

export interface ApiCustomerOnboardingReceipt {
  reference: string;
  status: string;
}

@Injectable({ providedIn: 'root' })
export class ApiCustomerOnboardingService {
  private readonly rest = inject(RestService);

  submit = (input: SubmitApiCustomerOnboardingInput, config?: Partial<Rest.Config>) =>
    this.rest.request<SubmitApiCustomerOnboardingInput, ApiCustomerOnboardingReceipt>(
      { method: 'POST', url: '/api/v1/onboarding/requests', body: input },
      { apiName: 'default', skipHandleError: true, ...config },
    );
}
