import { mapEnumToOptions } from '@abp/ng.core';

export enum ContactPhoneRole {
  Secondary = 0,
  Accounts = 1,
  Purchase = 2,
  Owner = 3,
  Other = 4,
}

export const contactPhoneRoleOptions = mapEnumToOptions(ContactPhoneRole);
