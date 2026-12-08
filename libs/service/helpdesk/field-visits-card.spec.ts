import { visitStatus } from './field-visits-card';

describe('visitStatus', () => {
  it('names each visit state', () => {
    expect(visitStatus('SignedOff')).toEqual({ label: 'Signed off', tone: 'good' });
    expect(visitStatus('AwaitingSignOff').tone).toBe('warn');
    expect(visitStatus('Open').label).toBe('On site');
  });
});
