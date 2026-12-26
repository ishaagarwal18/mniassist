import { acceptedLinesOf, defaultPicks, takenQuantity } from './quotation-accept.logic';

const lines = [
  { id: 'a', quantity: 4 },
  { id: 'b', quantity: 2 },
  { id: 'c', quantity: 1 },
  { id: 'd', quantity: 10 },
];

describe('accepting part of a quotation', () => {
  it('takes every line as quoted when nothing is changed', () => {
    expect(acceptedLinesOf(lines, defaultPicks(lines))).toBeUndefined();
  });

  it('leaves out a line that is not ticked', () => {
    const picks = { ...defaultPicks(lines), d: { on: false, qty: '10' } };
    expect(acceptedLinesOf(lines, picks)).toEqual([
      { lineId: 'a', quantity: 4 },
      { lineId: 'b', quantity: 2 },
      { lineId: 'c', quantity: 1 },
    ]);
  });

  it('takes fewer of a line, never more than was quoted', () => {
    const picks = { ...defaultPicks(lines), a: { on: true, qty: '3' }, b: { on: true, qty: '9' } };
    const r = acceptedLinesOf(lines, picks)!;
    expect(r.find((x) => x.lineId === 'a')?.quantity).toBe(3);
    expect(r.find((x) => x.lineId === 'b')?.quantity).toBe(2);
  });

  it('counts a blank, zero or nonsense quantity as not taken', () => {
    const l = { id: 'a', quantity: 4 };
    expect(takenQuantity(l, { on: true, qty: '' })).toBe(0);
    expect(takenQuantity(l, { on: true, qty: '0' })).toBe(0);
    expect(takenQuantity(l, { on: true, qty: 'x' })).toBe(0);
    expect(takenQuantity(l, { on: false, qty: '4' })).toBe(0);
  });

  it('is an empty list when nothing is taken', () => {
    const picks = Object.fromEntries(lines.map((l) => [l.id, { on: false, qty: '1' }]));
    expect(acceptedLinesOf(lines, picks)).toEqual([]);
  });
});
