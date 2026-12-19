import { describe, expect, it } from 'vitest';

import { MachineScanAction } from '@autoreach/api/support/machine-qr.service';
import { lastScannedText, scanActionText } from './machine-qr.logic';

describe('scanActionText', () => {
  it('names what the visitor did', () => {
    expect(scanActionText(MachineScanAction.View)).toBe('Opened');
    expect(scanActionText(MachineScanAction.Breakdown)).toBe('Reported a breakdown');
    expect(scanActionText(MachineScanAction.Spare)).toBe('Opened spares');
  });

  it('has words for every action, so a new one cannot show as a number', () => {
    const actions = Object.values(MachineScanAction).filter((v) => typeof v === 'number');
    for (const a of actions) expect(scanActionText(a as MachineScanAction)).not.toBe('Scanned');
  });

  it('says Scanned for an action it does not know', () => {
    expect(scanActionText(999 as MachineScanAction)).toBe('Scanned');
  });
});

describe('lastScannedText', () => {
  const now = Date.parse('2026-12-19T10:00:00Z');
  const ago = (days: number) => new Date(now - days * 86_400_000).toISOString();

  it('says never when there is no scan', () => {
    expect(lastScannedText(null, now)).toBe('Never scanned');
    expect(lastScannedText(undefined, now)).toBe('Never scanned');
    expect(lastScannedText('', now)).toBe('Never scanned');
  });

  it('counts days, then months after two months', () => {
    expect(lastScannedText(ago(0), now)).toBe('Last scanned today');
    expect(lastScannedText(ago(1), now)).toBe('Last scanned yesterday');
    expect(lastScannedText(ago(5), now)).toBe('Last scanned 5 days ago');
    expect(lastScannedText(ago(59), now)).toBe('Last scanned 59 days ago');
    expect(lastScannedText(ago(90), now)).toBe('Last scanned 3 months ago');
  });
});
