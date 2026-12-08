import { languageName } from './template-languages';

describe('languageName', () => {
  it('names a language, falling back on the base code', () => {
    expect(languageName('hi')).toBe('Hindi');
    expect(languageName('en_IN')).toBe('English');
    expect(languageName('xx')).toBe('xx');
  });
});
