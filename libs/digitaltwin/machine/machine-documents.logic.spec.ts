import { describe, expect, it } from 'vitest';

import { AssetDocumentKind } from '@autoreach/api/pipeline/asset-document-kind.enum';
import {
  documentKindLabel,
  fileProblem,
  formatSize,
  groupDocuments,
  guessKind,
  MAX_DOCUMENT_BYTES,
  toDocView,
} from './machine-documents.logic';

const doc = (
  id: string,
  name: string,
  version: number,
  at: string,
  kind = AssetDocumentKind.ProgramBackup,
) => toDocView({ id, name, version, kind, uploadedAtUtc: at, isLatest: false });

describe('machine-documents.logic', () => {
  it('reads an API document with defaults for what is missing', () => {
    expect(toDocView({})).toMatchObject({
      id: '',
      name: '',
      version: 1,
      isLatest: true,
      sizeBytes: 0,
      note: null,
    });
    expect(documentKindLabel(AssetDocumentKind.ProgramBackup)).toBe('Program backup');
  });

  it('folds earlier versions under the latest of each name and kind, newest upload first', () => {
    const groups = groupDocuments([
      doc('a1', 'Line 3.zip', 1, '2026-11-01T10:00:00Z'),
      doc('a2', 'line 3.ZIP', 2, '2026-12-05T10:00:00Z'),
      doc('m1', 'Line 3.zip', 1, '2026-12-08T10:00:00Z', AssetDocumentKind.Manual),
      doc('b1', 'Wiring.pdf', 1, '2026-10-01T10:00:00Z', AssetDocumentKind.Drawing),
    ]);

    expect(groups.map((g) => g.latest.id)).toEqual(['m1', 'a2', 'b1']);
    const program = groups.find((g) => g.latest.id === 'a2')!;
    expect(program.older.map((d) => d.id)).toEqual(['a1']);
    expect(groups.find((g) => g.latest.id === 'm1')!.older).toEqual([]);
  });

  it('formats sizes in B, KB and MB', () => {
    expect(formatSize(512)).toBe('512 B');
    expect(formatSize(2048)).toBe('2.0 KB');
    expect(formatSize(300 * 1024)).toBe('300 KB');
    expect(formatSize(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatSize(40 * 1024 * 1024)).toBe('40 MB');
  });

  it('guesses a kind from the extension, including vendor program formats', () => {
    expect(guessKind('drive manual.PDF')).toBe(AssetDocumentKind.Manual);
    expect(guessKind('panel.jpg')).toBe(AssetDocumentKind.Photo);
    expect(guessKind('layout.dwg')).toBe(AssetDocumentKind.Drawing);
    expect(guessKind('line3.ap17')).toBe(AssetDocumentKind.ProgramBackup);
    expect(guessKind('Main.zap16')).toBe(AssetDocumentKind.ProgramBackup);
    expect(guessKind('plant.ACD')).toBe(AssetDocumentKind.ProgramBackup);
    expect(guessKind('export.L5X')).toBe(AssetDocumentKind.ProgramBackup);
    expect(guessKind('backup.zip')).toBe(AssetDocumentKind.ProgramBackup);
    expect(guessKind('notes')).toBe(AssetDocumentKind.Other);
  });

  it('refuses an empty, oversized or blocked file the way the API does', () => {
    expect(fileProblem({ name: 'manual.pdf', size: 1000 })).toBeNull();
    expect(fileProblem({ name: 'x.zip', size: MAX_DOCUMENT_BYTES })).toBeNull();
    expect(fileProblem({ name: 'manual.pdf', size: 0 })).toBe('The file is empty.');
    expect(fileProblem({ name: 'x.zip', size: MAX_DOCUMENT_BYTES + 1 })).toBe(
      'A file must be under 50 MB.',
    );
    expect(fileProblem({ name: 'setup.EXE', size: 5 })).toContain('.exe');
    expect(fileProblem({ name: 'logo.svg', size: 5 })).toContain('.svg');
  });
});
