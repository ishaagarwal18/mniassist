import { bootstrapApplication } from '@angular/platform-browser';

import { appConfig } from './app/app.config';
import { App } from './app/app';
import { captureThirdPartyCallback } from '@autoreach/core/auth/third-party-callback';
import { captureAttribution } from '@autoreach/core/util/attribution';

// Before ABP's OAuth start-up can mistake Meta's ?code=&state= for our own sign-in callback.
captureThirdPartyCallback();
// Campaign tags must be read before the router can change the address.
captureAttribution();

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
