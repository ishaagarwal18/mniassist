import {
  GoogleAdsLeadSource,
  GoogleAdsLeadStatus,
  GoogleAdsQualification,
  GoogleAdsResponseStatus,
} from '@autoreach/api/google-ads/google-ads.service';

export type Tone = 'neutral' | 'amber' | 'teal' | 'good' | 'warn' | 'bad';

export function sourceLabel(s: GoogleAdsLeadSource): string {
  return s === GoogleAdsLeadSource.LeadForm ? 'Google lead form' : 'Website form';
}

export function statusLabel(s: GoogleAdsLeadStatus, isTest: boolean): string {
  if (isTest) return 'Test';
  switch (s) {
    case GoogleAdsLeadStatus.Imported:
      return 'In the CRM';
    case GoogleAdsLeadStatus.Duplicate:
      return 'Added to open enquiry';
    case GoogleAdsLeadStatus.Rejected:
      return 'Rejected';
    case GoogleAdsLeadStatus.Failed:
      return 'Failed';
    default:
      return 'Received';
  }
}

export function statusTone(s: GoogleAdsLeadStatus, isTest: boolean): Tone {
  if (isTest) return 'neutral';
  if (s === GoogleAdsLeadStatus.Imported || s === GoogleAdsLeadStatus.Duplicate) return 'good';
  if (s === GoogleAdsLeadStatus.Failed || s === GoogleAdsLeadStatus.Rejected) return 'bad';
  return 'amber';
}

export function qualificationLabel(q: GoogleAdsQualification): string {
  return q === GoogleAdsQualification.Qualified
    ? 'Qualified'
    : q === GoogleAdsQualification.NotQualified
      ? 'Not qualified'
      : '—';
}

export function qualificationTone(q: GoogleAdsQualification): Tone {
  return q === GoogleAdsQualification.Qualified
    ? 'good'
    : q === GoogleAdsQualification.NotQualified
      ? 'warn'
      : 'neutral';
}

export function responseLabel(r: GoogleAdsResponseStatus): string {
  switch (r) {
    case GoogleAdsResponseStatus.Started:
      return 'Answered';
    case GoogleAdsResponseStatus.Completed:
      return 'Completed';
    case GoogleAdsResponseStatus.Skipped:
      return 'Not sent';
    default:
      return 'Waiting';
  }
}

export function responseTone(r: GoogleAdsResponseStatus): Tone {
  return r === GoogleAdsResponseStatus.Started || r === GoogleAdsResponseStatus.Completed
    ? 'good'
    : r === GoogleAdsResponseStatus.Skipped
      ? 'warn'
      : 'neutral';
}

/** A failed or never-processed lead can be tried again; a test lead never becomes a record. */
export function canRetry(status: GoogleAdsLeadStatus, isTest: boolean): boolean {
  return (
    !isTest && (status === GoogleAdsLeadStatus.Failed || status === GoogleAdsLeadStatus.Received)
  );
}

export function minuteToTime(minute: number | null | undefined): string {
  if (minute === null || minute === undefined) return '';
  const m = Math.min(Math.max(minute, 0), 1439);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function timeToMinute(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec((value ?? '').trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h > 23 || m > 59 ? null : h * 60 + m;
}

/** The full address to paste into Google Ads (or a site): the API's address plus the connection's path. */
export function webhookUrl(apiBase: string, path: string): string {
  return `${(apiBase ?? '').replace(/\/+$/, '')}${path.startsWith('/') ? '' : '/'}${path}`;
}

/** A starting point for a website form's script: posts the visitor's answers with the click ids and campaign values read from the page address. */
export function siteSnippet(url: string): string {
  return [
    '<script>',
    'async function sendLead(form) {',
    '  const q = new URLSearchParams(location.search);',
    '  const body = {',
    '    name: form.name.value, phone: form.phone.value, email: form.email.value,',
    '    message: form.message ? form.message.value : "",',
    '    gclid: q.get("gclid"), gbraid: q.get("gbraid"), wbraid: q.get("wbraid"),',
    '    utm_source: q.get("utm_source"), utm_medium: q.get("utm_medium"), utm_campaign: q.get("utm_campaign"),',
    '    landing_page: location.href, website: form.website ? form.website.value : "",',
    '    captcha_token: form["cf-turnstile-response"] ? form["cf-turnstile-response"].value : ""',
    '  };',
    `  await fetch("${url}", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });`,
    '}',
    '</script>',
  ].join('\n');
}

/** Cities and words are typed as a list; this tidies a list the way the API reads it. */
export function tidyList(value: string | null | undefined): string {
  return (value ?? '')
    .split(/[,;\n]/)
    .map((x) => x.trim())
    .filter((x) => x.length > 0)
    .join(', ');
}

/** Wording the workspace can start from. Drafts, to be read and changed by the people responsible for consent and messaging rules before use. */
export interface SuggestedText {
  readonly title: string;
  readonly where: string;
  readonly text: string;
}

export const SUGGESTED_CONSENT_WORDING =
  'By submitting this form I agree that [Company name] may contact me about my enquiry by phone call, WhatsApp, SMS and email, including on a number registered for Do Not Disturb. I can ask to stop at any time.';

export const SUGGESTED_CALL_PURPOSE =
  'You are a courteous assistant calling on behalf of the company named in the variables. The person has just sent an enquiry through a Google ad, so greet them by name, say who you are calling for and that you are following up on their enquiry, and ask if now is a good time. If it is, find out the product or need, the quantity, the city or delivery location and when they need it. Offer to have a specialist call them back or to send details on WhatsApp. Never state or hint at a price, discount, stock, delivery date or warranty. If they say they are not interested or ask not to be called, apologise, say you will not call again and end the call. Keep the call under three minutes. Speak in the language they answer in (Hindi, English or Marathi).';

export const SUGGESTED_TEXTS: readonly SuggestedText[] = [
  {
    title: 'WhatsApp template, English',
    where: 'Register as a Utility template with two variables: 1 = name, 2 = company',
    text: 'Hello {{1}}, thank you for your enquiry with {{2}}. Our team will contact you shortly. To help us respond faster, please reply with the product you need, the quantity and your delivery location.',
  },
  {
    title: 'WhatsApp template, Hindi',
    where: 'The same template in Hindi, with the same two variables',
    text: 'नमस्ते {{1}}, {{2}} से संपर्क करने के लिए धन्यवाद। हमारी टीम जल्द ही आपसे संपर्क करेगी। जल्दी जवाब देने के लिए कृपया बताएँ कि आपको कौन सा उत्पाद, कितनी मात्रा में और किस स्थान पर चाहिए।',
  },
  {
    title: 'SMS template (DLT)',
    where: 'Register as a service-implicit template with two variables: name, company',
    text: 'Dear {#var#}, thank you for your enquiry with {#var#}. Our team will call you shortly. Reply STOP to opt out.',
  },
];
