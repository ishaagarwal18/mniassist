import { Environment } from '@abp/ng.core';

/**
 * Production environment. `rootNamespace` must match the RootNamespace in
 * Directory.Build.props — `abp generate-proxy -t ng` reads it to work out the
 * folder layout under libs/api.
 */
export const environment = {
  production: false,
  /** The sales team's WhatsApp number, digits with country code (e.g. 919812345678).
   *  Shows "Talk to us on WhatsApp" in the public footer; blank hides it. */
  salesWhatsApp: '',
  /** Google Analytics and Google Ads on the marketing pages, after the visitor accepts.
   *  A blank gaMeasurementId means no banner and nothing loaded. See libs/core/util/analytics.ts. */
  analytics: {
    gaMeasurementId: '',
    googleAdsId: '',
    googleAdsSignupLabel: '',
    hosts: [] as string[],
  },
  /** The AI call rate the public ROI calculator starts with: rupees a minute, excluding GST. An estimate
   *  from provider list prices for the lower-cost voice model (about ₹3 a minute with an Exotel line) plus
   *  margin; the best-quality model costs about ₹6. Null leaves the box empty. */
  aiCallRatePerMinute: 4 as number | null,
  /** The code of the lead form (CRM → Web forms) that takes demo requests: the last part of its /f/ address.
   *  Shows "Book a demo" on the home page; blank hides it. */
  demoFormCode: '',
  /** Full profile URLs for the public footer's social icons; a blank one is not shown. */
  social: { linkedin: '', youtube: '', x: '', instagram: '', facebook: '' },
  /** The registered office and Corporate Identity Number shown in the public footer; blank hides each. */
  company: { address: '', cin: '' },

  /** Set false once the API is running to bind the UI to live data. */
  /** Syncfusion licence key (paste yours here). Empty shows Syncfusion's licence notice. */
  syncfusionLicenseKey:
    'Ngo9BigBOggjHTQxAR8/V1JBaF5cXmRCd1p/TH5YfUNzdUVEY1ZUTXxaS1ZhSXxVd0VjXX9ecXJUQmJVVkF9XEc=',

  application: {
    baseUrl: 'https://localhost:4200',
    name: 'MNI Assist',
  },

  oAuthConfig: {
    issuer: 'https://localhost:4200/',
    redirectUri: 'https://localhost:4200',
    clientId: 'AutoReach_App',
    // Resource-owner password grant — the in-app /login form posts straight to
    // /connect/token. See environment.development.ts.
    responseType: 'password',
    // Sign-in is the password grant (and our account_switch / external_login grants), none of
    // which sends a nonce, so the library's ID-token check would always report "Wrong nonce:
    // undefined". The app authorises with the access token alone and never reads the ID token.
    oidc: false,
    scope: 'openid profile offline_access AutoReach',
    requireHttps: true,
    // Discovery comes from production via the dev proxy (see proxy.prod-api.mjs).
    skipIssuerCheck: true,
    strictDiscoveryDocumentValidation: false,
  },

  apis: {
    default: {
      url: 'https://localhost:4200',
      rootNamespace: 'Mni.AutoReach',
    },
    AutoReach: {
      url: 'https://localhost:4200',
      rootNamespace: 'Mni.AutoReach',
    },
  },
} as Environment & {
  syncfusionLicenseKey: string;
  salesWhatsApp: string;
  aiCallRatePerMinute: number | null;
  demoFormCode: string;
  social: Record<string, string>;
  company: { address: string; cin: string };
  analytics: {
    gaMeasurementId: string;
    googleAdsId: string;
    googleAdsSignupLabel: string;
    hosts: string[];
  };
};
