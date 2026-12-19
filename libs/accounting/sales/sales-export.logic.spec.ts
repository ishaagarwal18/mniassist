import { describe, expect, it } from 'vitest';

import { SalesExportFormat } from '@autoreach/api/sales/sales-enums';
import { blobErrorMessage, exportExtension, safeFileName } from './sales-export.logic';

describe('exportExtension', () => {
  it('trusts what the server sent over what was asked for', () => {
    expect(exportExtension(new Blob([''], { type: 'text/html' }), SalesExportFormat.Excel)).toBe(
      'html',
    );
    expect(
      exportExtension(
        new Blob([''], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
        SalesExportFormat.Pdf,
      ),
    ).toBe('xlsx');
  });

  it('falls back to the format asked for, then to PDF', () => {
    expect(exportExtension(new Blob(['']), SalesExportFormat.Excel)).toBe('xlsx');
    expect(
      exportExtension(new Blob([''], { type: 'application/pdf' }), SalesExportFormat.Pdf),
    ).toBe('pdf');
  });
});

describe('safeFileName', () => {
  it('replaces the characters Windows refuses, once per run', () => {
    expect(safeFileName('INV/2026:12*?')).toBe('INV-2026-12-');
    expect(safeFileName('a\\b|c')).toBe('a-b-c');
  });

  it('keeps a clean name, trims it, and never returns an empty one', () => {
    expect(safeFileName('Quote 42')).toBe('Quote 42');
    expect(safeFileName('  Quote 42  ')).toBe('Quote 42');
    expect(safeFileName('   ')).toBe('document');
    expect(safeFileName('')).toBe('document');
  });
});

describe('blobErrorMessage', () => {
  it('reads the server message out of a Blob error body', async () => {
    const body = new Blob([JSON.stringify({ error: { message: 'The order is locked.' } })]);
    expect(await blobErrorMessage({ error: body }, 'Could not download.')).toBe(
      'The order is locked.',
    );
  });

  it('reads a body that is already parsed', async () => {
    expect(
      await blobErrorMessage({ error: { error: { message: 'No such invoice.' } } }, 'fallback'),
    ).toBe('No such invoice.');
  });

  it('uses the fallback for a missing, unreadable or very long message', async () => {
    expect(await blobErrorMessage(undefined, 'fallback')).toBe('fallback');
    expect(await blobErrorMessage({ error: new Blob(['not json']) }, 'fallback')).toBe('fallback');
    const long = 'x'.repeat(400);
    expect(await blobErrorMessage({ error: { error: { message: long } } }, 'fallback')).toBe(
      'fallback',
    );
  });
});
