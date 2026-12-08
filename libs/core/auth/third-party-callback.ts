import { Params } from '@angular/router';

/**
 * Facebook/Instagram send the browser back with `?code=…&state=…`. ABP's OAuth start-up runs
 * `oAuthService.tryLogin()` on every page load, which treats any `code`/`state` pair as the app's
 * own sign-in callback and wipes it from the URL (then fails the state check), so the callback
 * page never saw Meta's code and `complete-login` was never called.
 *
 * {@link captureThirdPartyCallback} runs in main.ts before Angular boots: on one of these paths it
 * moves the query into sessionStorage and leaves a clean URL; {@link callbackParams} hands it to the
 * page once.
 */
const CALLBACK_PATHS = [
  '/messenger/oauth-callback',
  '/instagram/oauth-callback',
  '/channels/lead-forms/callback',
  '/analytics/ads/callback',
];
const KEY = 'ar.thirdPartyCallback';

export function captureThirdPartyCallback(win: Window = window): void {
  try {
    const { pathname, search } = win.location;
    const path = pathname.replace(/\/+$/, '');
    if (!CALLBACK_PATHS.includes(path) || !search) return;
    const query: Params = {};
    new URLSearchParams(search).forEach((v, k) => (query[k] = v));
    win.sessionStorage.setItem(KEY, JSON.stringify({ path, query }));
    // Drop the query and Facebook's "#_=_" so nothing else reads the code.
    win.history.replaceState(win.history.state, '', path);
  } catch {
    /* storage blocked: fall back to whatever is still in the URL */
  }
}

/** The callback query for this page: the captured one (read once), else the route's own. */
export function callbackParams(routeParams: Params, win: Window = window): Params {
  try {
    const raw = win.sessionStorage.getItem(KEY);
    if (raw) {
      win.sessionStorage.removeItem(KEY);
      const saved = JSON.parse(raw) as { path: string; query: Params };
      if (saved.path === win.location.pathname.replace(/\/+$/, '')) return { ...routeParams, ...saved.query };
    }
  } catch {
    /* ignore */
  }
  return routeParams;
}
