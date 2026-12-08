import { exportToken } from './contact-export-page';

describe('exportToken', () => {
  it('reads the token from the API download link', () => {
    expect(exportToken('/api/auto-reach/contact-export/abc/download?token=x%2By')).toBe('x+y');
  });

  it('is null without a link or token', () => {
    expect(exportToken(null)).toBeNull();
    expect(exportToken('/api/auto-reach/contact-export/abc/download')).toBeNull();
  });
});
