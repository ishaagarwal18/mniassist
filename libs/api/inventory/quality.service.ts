import { Rest, RestService } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

export type NcrSeverity = 'Minor' | 'Major' | 'Critical';
export type NcrState = 'Open' | 'ActionAssigned' | 'Closed';

export interface NonConformanceReportDto {
  id: string;
  number: string;
  description: string;
  productId?: string | null;
  partNumber?: string | null;
  supplierId?: string | null;
  supplierName?: string | null;
  source?: string | null;
  severity: NcrSeverity;
  state: NcrState;
  rootCause?: string | null;
  correctiveAction?: string | null;
  actionDueOn?: string | null;
  createdAtUtc: string;
  closedAtUtc?: string | null;
  closingNote?: string | null;
}

export interface CalibrationRecordDto {
  id: string;
  productId: string;
  partNumber: string;
  name: string;
  serialNumber?: string | null;
  calibratedOn: string;
  nextDueOn: string;
  certificateNumber?: string | null;
  performedBy?: string | null;
  passed: boolean;
  notes?: string | null;
  /** Days until it is due; negative when overdue. */
  daysToDue: number;
}

/** Non-conformance reports and calibration records. */
@Injectable({ providedIn: 'root' })
export class QualityService {
  private restService = inject(RestService);
  apiName = 'AutoReach';
  private base = '/api/auto-reach/quality';

  private call<T>(
    method: 'GET' | 'POST',
    url: string,
    body?: unknown,
    params?: Record<string, unknown>,
    config?: Partial<Rest.Config>,
  ) {
    return this.restService.request<any, T>(
      { method, headers: { Accept: 'application/json' }, url: `${this.base}/${url}`, body, params },
      { apiName: this.apiName, ...config },
    );
  }

  getReports = (state?: string | null, config?: Partial<Rest.Config>) =>
    this.call<NonConformanceReportDto[]>(
      'GET',
      'reports',
      undefined,
      state ? { state } : undefined,
      config,
    );

  raiseReport = (
    input: {
      description: string;
      productId?: string | null;
      supplierId?: string | null;
      source?: string | null;
      severity: NcrSeverity;
    },
    config?: Partial<Rest.Config>,
  ) => this.call<NonConformanceReportDto>('POST', 'raise-report', input, undefined, config);

  assignAction = (
    id: string,
    input: { rootCause: string; correctiveAction: string; dueOn?: string | null },
    config?: Partial<Rest.Config>,
  ) => this.call<NonConformanceReportDto>('POST', `${id}/assign-action`, input, undefined, config);

  closeReport = (id: string, note?: string | null, config?: Partial<Rest.Config>) =>
    this.call<NonConformanceReportDto>(
      'POST',
      `${id}/close-report`,
      { note: note || null },
      undefined,
      config,
    );

  getCalibrations = (productId?: string | null, config?: Partial<Rest.Config>) =>
    this.call<CalibrationRecordDto[]>(
      'GET',
      'calibrations',
      undefined,
      productId ? { productId } : undefined,
      config,
    );

  recordCalibration = (
    input: {
      productId: string;
      serialNumber?: string | null;
      calibratedOn: string;
      nextDueOn: string;
      certificateNumber?: string | null;
      performedBy?: string | null;
      passed: boolean;
      notes?: string | null;
    },
    config?: Partial<Rest.Config>,
  ) => this.call<CalibrationRecordDto>('POST', 'record-calibration', input, undefined, config);

  getCalibrationsDue = (daysAhead = 30, config?: Partial<Rest.Config>) =>
    this.call<CalibrationRecordDto[]>('GET', 'calibrations-due', undefined, { daysAhead }, config);
}
