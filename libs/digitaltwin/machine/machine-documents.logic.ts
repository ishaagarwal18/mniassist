import { AssetDocumentKind } from '@autoreach/api/pipeline/asset-document-kind.enum';
import type { AssetDocumentDto } from '@autoreach/api/pipeline/models';

/** A document with every field present (the generated DTO marks them all optional). */
export interface DocView {
  id: string;
  kind: AssetDocumentKind;
  name: string;
  version: number;
  isLatest: boolean;
  sizeBytes: number;
  note: string | null;
  uploadedByName: string | null;
  uploadedAtUtc: string;
  /** The customer can download it from the re-order portal. */
  shared: boolean;
}

export interface DocGroup {
  kind: AssetDocumentKind;
  name: string;
  /** The highest version: the one to use. */
  latest: DocView;
  /** Earlier versions, newest first. */
  older: DocView[];
}

export const DOCUMENT_KINDS: readonly AssetDocumentKind[] = [
  AssetDocumentKind.Manual,
  AssetDocumentKind.Drawing,
  AssetDocumentKind.ProgramBackup,
  AssetDocumentKind.Photo,
  AssetDocumentKind.Other,
];

const KIND_TEXT: Record<AssetDocumentKind, string> = {
  [AssetDocumentKind.Manual]: 'Manual',
  [AssetDocumentKind.Drawing]: 'Drawing',
  [AssetDocumentKind.ProgramBackup]: 'Program backup',
  [AssetDocumentKind.Photo]: 'Photo',
  [AssetDocumentKind.Other]: 'Other',
};

export function documentKindLabel(kind: AssetDocumentKind): string {
  return KIND_TEXT[kind] ?? 'Other';
}

export function toDocView(d: AssetDocumentDto): DocView {
  return {
    id: d.id ?? '',
    kind: d.kind ?? AssetDocumentKind.Other,
    name: d.name ?? '',
    version: d.version ?? 1,
    isLatest: d.isLatest ?? true,
    sizeBytes: d.sizeBytes ?? 0,
    note: d.note ?? null,
    uploadedByName: d.uploadedByName ?? null,
    uploadedAtUtc: d.uploadedAtUtc ?? '',
    shared: d.sharedWithCustomer ?? false,
  };
}

/** One row per name and kind, with its earlier versions folded under it. Newest upload first. */
export function groupDocuments(docs: readonly DocView[]): DocGroup[] {
  const byKey = new Map<string, DocView[]>();
  for (const d of docs) {
    const key = `${d.kind}|${d.name.toUpperCase()}`;
    const list = byKey.get(key);
    if (list) list.push(d);
    else byKey.set(key, [d]);
  }

  const groups: DocGroup[] = [];
  for (const list of byKey.values()) {
    const sorted = [...list].sort((a, b) => b.version - a.version);
    groups.push({
      kind: sorted[0].kind,
      name: sorted[0].name,
      latest: sorted[0],
      older: sorted.slice(1),
    });
  }
  return groups.sort((a, b) => b.latest.uploadedAtUtc.localeCompare(a.latest.uploadedAtUtc));
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

const PHOTO = new Set(['jpg', 'jpeg', 'png', 'webp', 'heic', 'gif']);
const DRAWING = new Set(['dwg', 'dxf', 'dwf', 'step', 'stp']);
// Vendor project and backup formats: Siemens (TIA ap*/zap*, S7 s7p), Rockwell (acd, l5x, l5k), plus archives.
const PROGRAM = /^(zip|7z|rar|acd|l5x|l5k|s7p|zap\d*|ap\d+|aps|project|pro|gxw|gx\d|mwp)$/;

/** A sensible kind for a file, from its extension, so the person usually has nothing to pick. */
export function guessKind(fileName: string): AssetDocumentKind {
  const ext = fileName.includes('.') ? fileName.split('.').pop()!.toLowerCase() : '';
  if (PHOTO.has(ext)) return AssetDocumentKind.Photo;
  if (DRAWING.has(ext)) return AssetDocumentKind.Drawing;
  if (PROGRAM.test(ext)) return AssetDocumentKind.ProgramBackup;
  if (ext === 'pdf' || ext === 'doc' || ext === 'docx') return AssetDocumentKind.Manual;
  return AssetDocumentKind.Other;
}

/** The biggest file the API takes; checked before the upload so a large file is not sent for nothing. */
export const MAX_DOCUMENT_BYTES = 50 * 1024 * 1024;

/** Why a file cannot be uploaded, or null. Mirrors the API's size and type checks. */
export function fileProblem(file: { name: string; size: number }): string | null {
  if (file.size <= 0) return 'The file is empty.';
  if (file.size > MAX_DOCUMENT_BYTES) return 'A file must be under 50 MB.';
  const ext = file.name.includes('.') ? `.${file.name.split('.').pop()!.toLowerCase()}` : '';
  return BLOCKED.has(ext)
    ? `${ext} files can't be stored here. Zip it first if it is a program backup.`
    : null;
}

const BLOCKED = new Set([
  '.exe',
  '.dll',
  '.bat',
  '.cmd',
  '.com',
  '.scr',
  '.msi',
  '.js',
  '.mjs',
  '.vbs',
  '.ps1',
  '.sh',
  '.jar',
  '.html',
  '.htm',
  '.xhtml',
  '.svg',
  '.hta',
  '.lnk',
]);
