import { looksLikeEmail } from './login';

describe('sign in with SSO', () => {
  it('only looks up SSO for email addresses', () => {
    expect(looksLikeEmail('asha@acme.example')).toBe(true);
    expect(looksLikeEmail('asha')).toBe(false);
    expect(looksLikeEmail('+91 98765 43210')).toBe(false);
    expect(looksLikeEmail('asha@acme')).toBe(false);
  });
});
