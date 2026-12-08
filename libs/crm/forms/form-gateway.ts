import { Injectable, inject } from '@angular/core';

import { WebFormService } from '@autoreach/api/web-forms/web-form.service';

/** Where lead forms come from: the server. */
@Injectable({ providedIn: 'root' })
export class WebFormGateway {
  readonly api = inject(WebFormService);
}
