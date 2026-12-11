import { describe, expect, it } from 'vitest';
import { grayToRgba, stretchContrast, targetScale, toGray } from './card-image';

describe('card image clean-up', () => {
  it('turns colour into grey by how bright each colour looks', () => {
    const g = toGray(new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255]));
    expect([...g]).toEqual([76, 149, 29]);
  });

  it('stretches a dull photo to the full range', () => {
    const dull = new Uint8Array(1000).map((_, i) => 100 + (i % 50));
    const out = stretchContrast(dull);
    expect(Math.min(...out)).toBeLessThan(10);
    expect(Math.max(...out)).toBeGreaterThan(245);
  });

  it('leaves an already flat picture alone', () => {
    const flat = new Uint8Array(100).fill(120);
    expect([...stretchContrast(flat)]).toEqual([...flat]);
  });

  it('scales a small photo up and a huge one down, and leaves a good one', () => {
    expect(targetScale(900, 600)).toBe(2);
    expect(targetScale(5200, 3900)).toBe(0.5);
    expect(targetScale(2000, 1200)).toBe(1);
  });

  it('writes grey back as opaque RGBA', () => {
    expect([...grayToRgba(new Uint8Array([10, 200]))]).toEqual([
      10, 10, 10, 255, 200, 200, 200, 255,
    ]);
  });
});
