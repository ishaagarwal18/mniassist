import { dateOnly } from './guarantees-panel';

describe('bank guarantee edit', () => {
  it('reads the date part of an ISO date-time', () => {
    expect(dateOnly('2027-03-31T00:00:00')).toBe('2027-03-31');
    expect(dateOnly('2027-03-31')).toBe('2027-03-31');
  });
});
