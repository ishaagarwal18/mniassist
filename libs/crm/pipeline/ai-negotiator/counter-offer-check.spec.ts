import { rupeeTextToPaise } from './counter-offer-check';

describe('rupeeTextToPaise', () => {
  it('reads Indian-style amounts', () => {
    expect(rupeeTextToPaise('₹1,23,450.50')).toBe(12_345_050);
  });

  it('refuses zero and junk', () => {
    expect(rupeeTextToPaise('0')).toBeNull();
    expect(rupeeTextToPaise('lots')).toBeNull();
  });
});
