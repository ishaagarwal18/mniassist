import { describe, expect, it } from 'vitest';

import { cardLines } from './card-text';

describe('cardLines', () => {
  it('splits the OCR text into lines in reading order, whatever the line ending', () => {
    expect(cardLines('Asha Patel\r\nSales Manager\nAcme Controls')).toEqual([
      'Asha Patel',
      'Sales Manager',
      'Acme Controls',
    ]);
  });

  it('tidies each line: stray bars, bullets and underscores become spaces, and runs of spaces collapse', () => {
    expect(cardLines('  Asha  |  Patel  ')).toEqual(['Asha Patel']);
    expect(cardLines('• Sales • Manager')).toEqual(['Sales Manager']);
    expect(cardLines('Tel_____98200 12345')).toEqual(['Tel 98200 12345']);
  });

  it('drops empty lines and lines of one character, which are noise', () => {
    expect(cardLines('Asha\n\n   \nx\n|\nPatel')).toEqual(['Asha', 'Patel']);
  });

  it('keeps an email, a web address and a phone number intact', () => {
    expect(cardLines('asha@acme.in\nwww.acme.in\n+91 98200 12345')).toEqual([
      'asha@acme.in',
      'www.acme.in',
      '+91 98200 12345',
    ]);
  });

  it('is empty for no text', () => {
    expect(cardLines('')).toEqual([]);
    expect(cardLines(undefined as unknown as string)).toEqual([]);
  });
});
