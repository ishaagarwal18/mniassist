import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  EXTERNAL_LOGIN_CALLBACK,
  ExternalLoginState,
  SSO_PROVIDER,
  beginExternalLogin,
  beginSsoLogin,
  randomToken,
  saveStart,
  takeStart,
} from './external-login';

const provider = {
  name: 'google',
  clientId: 'cid-1',
  authorizeEndpoint: 'https://idp.test/authorize',
};

describe('randomToken', () => {
  it('is hexadecimal, twice as long as the bytes asked for, and different every time', () => {
    const a = randomToken();
    expect(a).toMatch(/^[0-9a-f]{48}$/);
    expect(randomToken(8)).toMatch(/^[0-9a-f]{16}$/);
    expect(randomToken()).not.toBe(a);
  });
});

describe('the start kept in the tab', () => {
  beforeEach(() => sessionStorage.clear());

  const start: ExternalLoginState = {
    provider: 'google',
    state: 's1',
    nonce: 'n1',
    mode: 'signin',
    rememberMe: true,
    workspace: 'acme',
    startedAt: 1_000,
  };

  it('is read back once and then gone, so a callback is good once', () => {
    saveStart(start);
    expect(takeStart()).toEqual(start);
    expect(takeStart()).toBeNull();
  });

  it('is nothing when nothing was saved, or when what was saved is not readable', () => {
    expect(takeStart()).toBeNull();
    sessionStorage.setItem('ar.externalLogin', '{not json');
    expect(takeStart()).toBeNull();
    // ... and the unreadable value is removed too.
    expect(sessionStorage.getItem('ar.externalLogin')).toBeNull();
  });
});

describe('beginning a sign-in', () => {
  const assign = vi.fn();
  const original = window.location;

  beforeEach(() => {
    sessionStorage.clear();
    assign.mockReset();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { origin: 'https://app.test', assign },
    });
  });

  afterEach(() =>
    Object.defineProperty(window, 'location', { configurable: true, value: original }),
  );

  it('remembers a fresh state and nonce and sends the browser to the provider with the same ones', () => {
    beginExternalLogin(provider, { mode: 'signin', rememberMe: false, workspace: 'acme' });

    const saved = takeStart()!;
    expect(saved).toMatchObject({
      provider: 'google',
      mode: 'signin',
      rememberMe: false,
      workspace: 'acme',
    });
    expect(saved.state).toMatch(/^[0-9a-f]{48}$/);
    expect(saved.nonce).toMatch(/^[0-9a-f]{48}$/);
    expect(saved.state).not.toBe(saved.nonce);

    const url = new URL(assign.mock.calls[0][0] as string);
    expect(url.origin + url.pathname).toBe('https://idp.test/authorize');
    expect(url.searchParams.get('client_id')).toBe('cid-1');
    expect(url.searchParams.get('state')).toBe(saved.state);
    expect(url.searchParams.get('nonce')).toBe(saved.nonce);
    expect(url.searchParams.get('redirect_uri')).toBe(`https://app.test${EXTERNAL_LOGIN_CALLBACK}`);
    expect(url.searchParams.get('login_hint')).toBeNull();
  });

  it('never reuses a state between two starts', () => {
    beginExternalLogin(provider, { mode: 'signin', rememberMe: false, workspace: '' });
    const first = takeStart()!.state;
    beginExternalLogin(provider, { mode: 'link', rememberMe: false, workspace: '' });
    expect(takeStart()!.state).not.toBe(first);
  });

  it("starts a workspace's own sign-in with the work email as the hint", () => {
    beginSsoLogin(
      { clientId: 'sso-client', authorizationEndpoint: 'https://sso.test/auth' },
      'asha@acme.test',
      { rememberMe: true, workspace: 'acme' },
    );

    const saved = takeStart()!;
    expect(saved).toMatchObject({
      provider: SSO_PROVIDER,
      mode: 'signin',
      ssoEmail: 'asha@acme.test',
      workspace: 'acme',
    });
    const url = new URL(assign.mock.calls[0][0] as string);
    expect(url.origin + url.pathname).toBe('https://sso.test/auth');
    expect(url.searchParams.get('client_id')).toBe('sso-client');
    expect(url.searchParams.get('login_hint')).toBe('asha@acme.test');
  });
});
