import { withPlus } from './format';

describe('withPlus', () => {
  it('shows exactly one leading +', () => {
    expect(withPlus('+91 98200 00001')).toBe('+91 98200 00001');
    expect(withPlus('919820000001')).toBe('+919820000001');
    expect(withPlus('++91 98200')).toBe('+91 98200');
    expect(withPlus(' +91 ')).toBe('+91');
  });

  it('is empty for no number', () => {
    expect(withPlus(null)).toBe('');
    expect(withPlus(undefined)).toBe('');
    expect(withPlus('  ')).toBe('');
    expect(withPlus('+')).toBe('');
  });
});
