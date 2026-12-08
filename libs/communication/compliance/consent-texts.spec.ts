import { versionState } from './consent-texts';

describe('versionState', () => {
  it('tells drafts, current and retired versions apart', () => {
    expect(versionState({ isPublished: false })).toBe('draft');
    expect(versionState({ isPublished: true })).toBe('current');
    expect(versionState({ isPublished: true, retiredAtUtc: '2026-11-01T00:00:00Z' })).toBe(
      'retired',
    );
  });
});
