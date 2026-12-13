import type {
  AddContactPhoneNumberInput,
  AuthoriseContactPhoneNumberInput,
  ContactPhoneNumberDto,
  OptOutContactPhoneNumberInput,
  UpdateContactPhoneNumberInput,
} from './models';
import { RestService, Rest } from '@abp/ng.core';
import type { ListResultDto } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

/** A customer's extra phone numbers (accounts, purchase, owner…): the list, who may be called, and opting a number out. */
@Injectable({
  providedIn: 'root',
})
export class ContactPhoneNumberService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  getList = (contactId: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, ListResultDto<ContactPhoneNumberDto>>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/contact-phone-number',
        params: { contactId },
      },
      { apiName: this.apiName, ...config },
    );

  add = (input: AddContactPhoneNumberInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, ContactPhoneNumberDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/contact-phone-number',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  update = (id: string, input: UpdateContactPhoneNumberInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, ContactPhoneNumberDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/contact-phone-number/${id}`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  authorise = (
    id: string,
    input: AuthoriseContactPhoneNumberInput,
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, ContactPhoneNumberDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/contact-phone-number/${id}/authorise`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  optOut = (id: string, input: OptOutContactPhoneNumberInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, ContactPhoneNumberDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/contact-phone-number/${id}/opt-out`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  delete = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      {
        method: 'DELETE',
        url: `/api/auto-reach/contact-phone-number/${id}`,
      },
      { apiName: this.apiName, ...config },
    );
}
