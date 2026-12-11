import { describe, expect, it } from 'vitest';
import { CARD_LANGUAGES, ocrLanguages } from './card-ocr';

describe('card OCR languages', () => {
  it('reads English alone for an English card', () => {
    expect(ocrLanguages('eng')).toBe('eng');
  });

  it('adds English to an Indian-language card, for the numbers and emails on it', () => {
    expect(ocrLanguages('hin')).toBe('hin+eng');
    expect(ocrLanguages('mar')).toBe('mar+eng');
    expect(ocrLanguages('guj')).toBe('guj+eng');
  });

  it('offers the four languages the app is in', () => {
    expect(CARD_LANGUAGES.map((l) => l.code)).toEqual(['eng', 'hin', 'mar', 'guj']);
  });
});
