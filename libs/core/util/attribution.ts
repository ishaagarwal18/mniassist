/**
 * Which campaign brought a visitor who then creates a workspace. An ad or email link lands on a public
 * page with UTM tags or a Google click ID, and those are gone from the address by the time the visitor
 * reaches sign-up, so they are kept in this browser until then. The latest tagged visit wins; a visit
 * without tags changes nothing.
 */
export interface SignupAttribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  gclid?: string;
  /** Google's click IDs where it cannot set a gclid (iOS). */
  gbraid?: string;
  wbraid?: string;
  /** The path the tagged link opened, without its query. */
  landingPage?: string;
  /** When that visit happened, ISO 8601. */
  visitedAt?: string;
}

const KEY = 'ar.attribution';
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
const MAX_LENGTH = 256;

const TAGS = [
  ['utm_source', 'utmSource'],
  ['utm_medium', 'utmMedium'],
  ['utm_campaign', 'utmCampaign'],
  ['utm_term', 'utmTerm'],
  ['utm_content', 'utmContent'],
  ['gclid', 'gclid'],
  ['gbraid', 'gbraid'],
  ['wbraid', 'wbraid'],
] as const;

/** Our marketing pages only: a customer's pay or signing link is not our campaign, and its path holds a token. */
export const PUBLIC_PAGE =
  /^\/(welcome|signup|roi|security|resources|api-onboarding|(industries|editions|solutions|compare)(\/[a-z0-9-]+)?)?\/?$/i;

/** Called once at start-up, before the router can change the address. */
export function captureAttribution(url = window.location.href, now = new Date()): void {
  try {
    const { pathname, searchParams } = new URL(url);
    if (!PUBLIC_PAGE.test(pathname)) return;
    const found: SignupAttribution = {};
    for (const [param, field] of TAGS) {
      const value = searchParams.get(param)?.trim().slice(0, MAX_LENGTH);
      if (value) found[field] = value;
    }
    if (!Object.keys(found).length) return;
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...found, landingPage: pathname, visitedAt: now.toISOString() }),
    );
  } catch {
    // Storage blocked or full: the visit is just not attributed.
  }
}

/** What to send with a sign-up, or null when no tagged visit is on record or it is too old. */
export function readAttribution(now = new Date()): SignupAttribution | null {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SignupAttribution | null;
    const age = now.getTime() - Date.parse(stored?.visitedAt ?? '');
    return age <= MAX_AGE_MS ? stored : null;
  } catch {
    return null;
  }
}

export function clearAttribution(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing stored if storage is blocked.
  }
}
