import { describe, expect, it } from 'vitest';

import { gstinStateCode, isKnownStateCode, isValidGstin, isValidPan } from './gstin';

/** The same samples as the API's GstinRulesTests, so the two cannot drift apart. */
describe('isValidGstin', () => {
  it.each(['27AAAAA0000A1Z5', '24BBBBB1111B1Z5', '  27aaaaa0000a1z5  ', '29ABCDE1234F2ZK'])(
    'accepts a well-formed GSTIN whatever its case or padding: %s',
    (g) => expect(isValidGstin(g)).toBe(true),
  );

  it.each([
    '',
    '   ',
    '27AAAAA0000A1Z', // one short
    '27AAAAA0000A1Z55', // one long
    'AAAAAAA0000A1Z5', // state code not digits
    '27AAAA10000A1Z5', // a digit where a letter belongs
    '27AAAAA0000A1X5', // the 14th character is always Z
    '27AAAAA0000A0Z5', // the 13th character cannot be 0
    '27AAAAA 0000A1Z5',
    '00AAAAA0000A1Z5', // no state has code 00
    '39AAAAA0000A1Z5', // nor 39 to 96
    '47AAAAA0000A1Z5',
    '98AAAAA0000A1Z5',
  ])('refuses a malformed one or an unissued state code: "%s"', (g) =>
    expect(isValidGstin(g)).toBe(false),
  );

  it.each(['01AAAAA0000A1Z5', '38AAAAA0000A1Z5', '97AAAAA0000A1Z5', '99AAAAA0000A1Z5'])(
    'accepts the state codes GST has issued: %s',
    (g) => expect(isValidGstin(g)).toBe(true),
  );

  it('treats a missing value as not valid rather than failing', () => {
    expect(isValidGstin(null)).toBe(false);
    expect(isValidGstin(undefined)).toBe(false);
  });
});

describe('isKnownStateCode', () => {
  it('knows 01 to 38, 97 and 99', () => {
    for (let n = 1; n <= 38; n++) expect(isKnownStateCode(String(n).padStart(2, '0'))).toBe(true);
    expect(isKnownStateCode('97')).toBe(true);
    expect(isKnownStateCode('99')).toBe(true);
  });

  it('refuses everything else', () => {
    for (const c of ['00', '39', '40', '96', '98', '7', '123', 'AB', ''])
      expect(isKnownStateCode(c)).toBe(false);
  });
});

describe('isValidPan', () => {
  it.each([
    ['AAAAA0000A', true],
    ['abcde1234f', true],
    [' ABCDE1234F ', true],
    ['AAAA00000A', false],
    ['AAAAA0000', false],
    ['AAAAA0000AA', false],
  ])('%s is %s', (pan, valid) => expect(isValidPan(pan)).toBe(valid));
});

describe('gstinStateCode', () => {
  it('reads the two digits a GSTIN starts with, even while it is still being typed', () => {
    expect(gstinStateCode('27AAAAA0000A1Z5')).toBe('27');
    expect(gstinStateCode(' 24b')).toBe('24');
    expect(gstinStateCode('27')).toBe('27');
  });

  it('gives nothing while it is too short or does not start with digits', () => {
    expect(gstinStateCode('2')).toBeNull();
    expect(gstinStateCode('')).toBeNull();
    expect(gstinStateCode('AB123')).toBeNull();
    expect(gstinStateCode(null)).toBeNull();
  });
});
