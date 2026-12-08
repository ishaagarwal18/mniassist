import { callbackParams, captureThirdPartyCallback } from './third-party-callback';

function fakeWindow(url: string) {
  const u = new URL(url);
  const store = new Map<string, string>();
  const win = {
    location: { pathname: u.pathname, search: u.search },
    history: {
      state: null,
      replaceState: (_s: unknown, _t: string, path: string) => {
        win.location.pathname = path;
        win.location.search = '';
      },
    },
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
  };
  return win as unknown as Window;
}

describe('third-party callback capture', () => {
  it('moves Meta code/state out of the URL and hands them to the page once', () => {
    const win = fakeWindow('https://mniassist.com/messenger/oauth-callback?code=abc&state=xyz#_=_');
    captureThirdPartyCallback(win);
    expect(win.location.search).toBe('');
    expect(callbackParams({}, win)).toEqual({ code: 'abc', state: 'xyz' });
    expect(callbackParams({}, win)).toEqual({});
  });

  it('leaves other pages alone (our own sign-in callback included)', () => {
    const win = fakeWindow('https://mniassist.com/home?code=abc&state=xyz');
    captureThirdPartyCallback(win);
    expect(win.location.search).toBe('?code=abc&state=xyz');
    expect(callbackParams({ a: '1' }, win)).toEqual({ a: '1' });
  });

  it('covers lead forms and ad accounts', () => {
    for (const p of ['/channels/lead-forms/callback', '/analytics/ads/callback', '/instagram/oauth-callback']) {
      const win = fakeWindow(`https://mniassist.com${p}?code=c&state=s`);
      captureThirdPartyCallback(win);
      expect(callbackParams({}, win)).toEqual({ code: 'c', state: 's' });
    }
  });
});
