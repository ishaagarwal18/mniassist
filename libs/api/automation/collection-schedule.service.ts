import { RestService, Rest } from '@abp/ng.core';
import type { ListResultDto } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

/** A payment-reminder schedule (an Invoice overdue automation) a customer or invoice can be given. */
export interface ScheduleChoiceDto {
  id: string;
  name: string;
  state: 'Active' | 'Draft' | 'Paused';
  assignedOnly: boolean;
}

export interface ScheduleAssignmentDto {
  id: string;
  scope: 'customer' | 'invoice';
  customerId?: string | null;
  invoiceKind?: 'erp' | 'sales' | null;
  invoiceId?: string | null;
  automationId: string;
  automationName: string;
}

export interface AssignScheduleInput {
  scope: 'customer' | 'invoice';
  customerId?: string | null;
  invoiceKind?: 'erp' | 'sales' | null;
  invoiceId?: string | null;
  automationId: string;
}

/** Which schedule a customer or invoice follows. */
@Injectable({ providedIn: 'root' })
export class CollectionScheduleService {
  private readonly restService = inject(RestService);
  apiName = 'Default';

  private readonly base = '/api/auto-reach/collection-schedule';

  getChoices = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, ListResultDto<ScheduleChoiceDto>>(
      { method: 'GET', url: `${this.base}/choices` },
      { apiName: this.apiName, ...config },
    );

  getAssignments = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, ListResultDto<ScheduleAssignmentDto>>(
      { method: 'GET', url: `${this.base}/assignments` },
      { apiName: this.apiName, ...config },
    );

  assign = (input: AssignScheduleInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, ScheduleAssignmentDto>(
      { method: 'POST', url: `${this.base}/assign`, body: input },
      { apiName: this.apiName, ...config },
    );

  clear = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      { method: 'POST', url: `${this.base}/${id}/clear` },
      { apiName: this.apiName, ...config },
    );
}
