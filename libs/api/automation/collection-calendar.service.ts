import { RestService, Rest } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

/** One weekday of a calendar. Only `isOpen` matters for collections; the opening times are ignored. */
export interface CollectionDayDto {
  day: number;
  isOpen: boolean;
  opens?: string | null;
  closes?: string | null;
}

export interface CollectionHolidayDto {
  date: string;
  name: string;
}

/** The days payment follow-ups avoid. `isOwn` is false while collections follow the Auto-replies business hours. */
export interface CollectionCalendarDto {
  isOwn: boolean;
  timeZoneId: string;
  days: CollectionDayDto[];
  holidays: CollectionHolidayDto[];
}

export interface UpdateCollectionCalendarInput {
  timeZoneId: string;
  days: CollectionDayDto[];
  holidays: CollectionHolidayDto[];
}

/** The collections calendar. Routes are by ABP convention and are checked by `scripts/check-proxy-routes.mjs`. */
@Injectable({ providedIn: 'root' })
export class CollectionCalendarService {
  private readonly restService = inject(RestService);
  apiName = 'Default';

  private readonly base = '/api/auto-reach/collection-calendar';

  get = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, CollectionCalendarDto>(
      { method: 'GET', url: `${this.base}` },
      { apiName: this.apiName, ...config },
    );

  update = (input: UpdateCollectionCalendarInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, CollectionCalendarDto>(
      { method: 'PUT', url: `${this.base}`, body: input },
      { apiName: this.apiName, ...config },
    );

  reset = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      { method: 'POST', url: `${this.base}/reset` },
      { apiName: this.apiName, ...config },
    );
}
