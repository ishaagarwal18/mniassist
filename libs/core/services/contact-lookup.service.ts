import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ContactService as ContactApi } from '@autoreach/api/contacts';

/** id + a human label, for the contact / enquiry pickers in the create dialogs. */
export interface PickerOption {
  id: string;
  label: string;
}

/** Contact typeahead for the pickers, so a screen that only needs to find a contact does not need the pipeline store. */
@Injectable({ providedIn: 'root' })
export class ContactLookup {
  private readonly contactApi = inject(ContactApi);

  async search(term: string): Promise<PickerOption[]> {
    const page = await firstValueFrom(
      this.contactApi.getList({
        filter: term.trim() || undefined,
        skipCount: 0,
        maxResultCount: 10,
      }),
    );
    return (page.items ?? []).map((c) => ({
      id: c.id!,
      label: [c.displayName ?? c.waId, c.companyName].filter(Boolean).join(' — '),
    }));
  }
}
