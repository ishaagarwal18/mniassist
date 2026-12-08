import { bootstrapApplication } from '@angular/platform-browser';

import { appConfig } from './app/app.config';
import { App } from './app/app';
import { captureThirdPartyCallback } from '@autoreach/core/auth/third-party-callback';

// Before ABP's OAuth start-up can mistake Meta's ?code=&state= for our own sign-in callback.
captureThirdPartyCallback();

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
