import { describe, expect, it } from 'vitest';

import { bandOf } from './pipeline.service';

describe('bandOf', () => {
  it('calls a score of 70 or more hot, 40 to 69 warm, and under 40 cold', () => {
    expect(bandOf(100)).toBe('hot');
    expect(bandOf(70)).toBe('hot');
    expect(bandOf(69)).toBe('warm');
    expect(bandOf(40)).toBe('warm');
    expect(bandOf(39)).toBe('cold');
    expect(bandOf(0)).toBe('cold');
  });
});
