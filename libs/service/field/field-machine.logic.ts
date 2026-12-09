import type { InstalledAssetDto } from '@autoreach/api/pipeline/models';
import type { InstalledComponentDto } from '@autoreach/api/pipeline/installed-component.service';

export type FieldMachineTab = 'status' | 'parts' | 'timeline' | 'documents';

export const FIELD_MACHINE_TABS: readonly { id: FieldMachineTab; label: string }[] = [
  { id: 'status', label: 'Status' },
  { id: 'parts', label: 'Parts' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'documents', label: 'Documents' },
];

/** The machine's heading, every field present. */
export interface MachineHeader {
  description: string;
  serialNumber: string | null;
  makeModel: string;
  site: string;
  contactId: string | null;
}

export function toHeader(a: InstalledAssetDto): MachineHeader {
  return {
    description: a.description ?? 'Machine',
    serialNumber: a.serialNumber ?? null,
    makeModel: [a.make, a.model].filter((x): x is string => !!x).join(' '),
    site: [a.siteName, a.siteCity].filter((x): x is string => !!x).join(', '),
    contactId: a.contactId ?? null,
  };
}

/** One part in the list an engineer reads at the panel. */
export interface PartRow {
  id: string;
  position: string | null;
  partNumber: string;
  description: string;
  quantity: number;
  firmware: string | null;
  /** The maker has stopped or is stopping it: worth a look while the cabinet is open. */
  flagged: boolean;
}

export function toPartRow(c: InstalledComponentDto): PartRow {
  return {
    id: c.id ?? '',
    position: c.position ?? null,
    partNumber: c.partNumber ?? '',
    description: c.description ?? '',
    quantity: c.quantity ?? 1,
    firmware: c.firmware ?? null,
    // Any stage other than Active (no stage at all means active).
    flagged: c.stage !== undefined && c.stage !== null && Number(c.stage) !== 0,
  };
}

/** Parts in the order they sit in the cabinet: by position, those with none last. */
export function sortParts(parts: readonly PartRow[]): PartRow[] {
  return [...parts].sort(
    (a, b) =>
      (a.position ?? '\uffff').localeCompare(b.position ?? '\uffff', undefined, {
        numeric: true,
      }) || a.partNumber.localeCompare(b.partNumber),
  );
}
