import { describe, expect, it } from 'vitest';

import { stateOf, StateSource } from './state';

const src = (o: Partial<{ loading: boolean; error: unknown; value: boolean }>): StateSource => ({
  isLoading: () => !!o.loading,
  error: () => o.error,
  hasValue: () => o.value ?? false,
  reload: () => true,
});

describe('stateOf', () => {
  it('shows loading on a first load', () => {
    expect(stateOf(src({ loading: true }), false, false, false)).toBe('loading');
  });
  it('shows loading, not empty, while a resource with an empty default loads', () => {
    expect(stateOf(src({ loading: true, value: true }), false, false, true)).toBe('loading');
  });
  it('keeps content on screen during a reload', () => {
    expect(stateOf(src({ loading: true, value: true }), false, false, false)).toBe('ready');
  });
  it('shows the error once loading has stopped', () => {
    expect(stateOf(src({ error: new Error('x') }), false, false, false)).toBe('error');
  });
  it('shows loading again while Retry runs after an error', () => {
    expect(stateOf(src({ loading: true, error: new Error('x') }), false, false, false)).toBe(
      'loading',
    );
  });
  it('shows empty when loaded with nothing', () => {
    expect(stateOf(src({ value: true }), false, false, true)).toBe('empty');
  });
  it('works from flags alone when there is no resource', () => {
    expect(stateOf(null, true, false, false)).toBe('loading');
    expect(stateOf(null, false, true, false)).toBe('error');
    expect(stateOf(null, false, false, false)).toBe('ready');
  });
});
