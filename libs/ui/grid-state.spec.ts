import {
  arrange,
  columnKey,
  keysToHide,
  parseLayout,
  sameLayout,
  serializeLayout,
} from './grid-state';

describe('grid layout memory', () => {
  it('names a column by its field, else its header, and gives action columns no name', () => {
    expect(columnKey({ field: 'reference', headerText: 'Ref' })).toBe('reference');
    expect(columnKey({ headerText: 'Line total' })).toBe('Line total');
    expect(columnKey({ headerText: '  ' })).toBeNull();
  });

  const key = (c: string) => (c.startsWith('_') ? null : c);

  it('arranges the columns in the saved order', () => {
    expect(arrange(['a', 'b', 'c', 'd'], key, ['c', 'a', 'd', 'b'])).toEqual(['c', 'a', 'd', 'b']);
  });

  it('changes nothing when the order is as saved', () => {
    expect(arrange(['a', 'b'], key, ['a', 'b'])).toEqual(['a', 'b']);
  });

  it('skips saved columns that are gone and puts new ones after the others', () => {
    expect(arrange(['a', 'b', 'c', 'new'], key, ['c', 'gone', 'a', 'b'])).toEqual([
      'c',
      'a',
      'b',
      'new',
    ]);
  });

  it('leaves columns without a name where they are', () => {
    expect(arrange(['a', 'b', '_actions'], key, ['b', 'a'])).toEqual(['b', 'a', '_actions']);
    expect(arrange(['_x', 'a', 'b'], key, ['b', 'a'])).toEqual(['_x', 'b', 'a']);
  });

  it('hides only columns the grid still has', () => {
    expect(keysToHide(['a', 'b'], ['b', 'gone'])).toEqual(['b']);
  });

  it('round-trips and ignores junk', () => {
    const layout = { order: ['a', 'b'], hidden: ['b'], shown: ['c'] };
    expect(parseLayout(serializeLayout(layout))).toEqual(layout);
    expect(parseLayout('not json')).toBeNull();
    expect(parseLayout(null)).toBeNull();
    expect(parseLayout('{"order":[1,"x"],"hidden":"no"}')).toEqual({
      order: ['x'],
      hidden: [],
      shown: [],
    });
  });

  it('compares layouts ignoring the order of the hidden ones', () => {
    expect(
      sameLayout(
        { order: ['a', 'b'], hidden: ['x', 'y'], shown: [] },
        { order: ['a', 'b'], hidden: ['y', 'x'], shown: [] },
      ),
    ).toBe(true);
    expect(
      sameLayout(
        { order: ['a', 'b'], hidden: [], shown: [] },
        { order: ['b', 'a'], hidden: [], shown: [] },
      ),
    ).toBe(false);
  });
});
