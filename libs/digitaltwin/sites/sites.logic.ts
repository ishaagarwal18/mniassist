import { AssetHealthBand } from '@autoreach/api/pipeline/asset-health-band.enum';
import { AssetNodeKind } from '@autoreach/api/pipeline/asset-node-kind.enum';
import type {
  AssetSiteDto,
  AssetSiteSummaryDto,
  AssetSiteTreeDto,
  SiteBackfillProposalDto,
} from '@autoreach/api/pipeline/models';

/** A node with every field present: the generated DTO marks them all optional, the API always sends them. */
export interface SiteNode {
  id: string;
  siteId: string;
  parentId: string | null;
  name: string;
  kind: AssetNodeKind;
  sortOrder: number;
  machineCount: number;
}

export interface SiteMachine {
  id: string;
  nodeId: string | null;
  description: string;
  serialNumber: string | null;
  /** "Make Model", or an empty string. */
  makeModel: string;
  isRetired: boolean;
}

export interface SiteView {
  id: string;
  name: string;
  city: string | null;
  machineCount: number;
  nodes: SiteNode[];
  machines: SiteMachine[];
}

/** Reads the tree the API sends into the strict shapes the page works with. */
export function toSiteView(t: AssetSiteTreeDto): SiteView {
  return {
    id: t.site?.id ?? '',
    name: t.site?.name ?? '',
    city: t.site?.city ?? null,
    machineCount: t.site?.machineCount ?? 0,
    nodes: (t.nodes ?? []).map((n) => ({
      id: n.id ?? '',
      siteId: n.siteId ?? '',
      parentId: n.parentId ?? null,
      name: n.name ?? '',
      kind: n.kind ?? AssetNodeKind.Area,
      sortOrder: n.sortOrder ?? 0,
      machineCount: n.machineCount ?? 0,
    })),
    machines: (t.machines ?? []).map((m) => ({
      id: m.id ?? '',
      nodeId: m.nodeId ?? null,
      description: m.description ?? '',
      serialNumber: m.serialNumber ?? null,
      makeModel: [m.make, m.model].filter((x): x is string => !!x).join(' '),
      isRetired: !!m.isRetired,
    })),
  };
}

/** One line of the site tree as drawn: the node and how far it is indented. */
export interface TreeRow {
  node: SiteNode;
  depth: number;
  /** Its place among siblings, for the up/down buttons. */
  index: number;
  siblings: number;
}

export const NODE_KINDS: readonly AssetNodeKind[] = [
  AssetNodeKind.Area,
  AssetNodeKind.Line,
  AssetNodeKind.Cell,
  AssetNodeKind.Panel,
];

const KIND_TEXT: Record<AssetNodeKind, string> = {
  [AssetNodeKind.Area]: 'Area',
  [AssetNodeKind.Line]: 'Line',
  [AssetNodeKind.Cell]: 'Cell',
  [AssetNodeKind.Panel]: 'Panel',
};

export function kindText(kind: AssetNodeKind): string {
  return KIND_TEXT[kind] ?? 'Node';
}

/** The kind a child usually is, so "add under a line" starts on Cell. */
export function suggestedChildKind(parent: AssetNodeKind | null): AssetNodeKind {
  if (parent === null) return AssetNodeKind.Area;
  return parent === AssetNodeKind.Area
    ? AssetNodeKind.Line
    : parent === AssetNodeKind.Line
      ? AssetNodeKind.Cell
      : AssetNodeKind.Panel;
}

function childrenOf(nodes: readonly SiteNode[], parentId: string | null): SiteNode[] {
  return nodes
    .filter((n) => (n.parentId ?? null) === parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

/** The nodes in drawing order (depth first, siblings by their order), with their depth. A node whose parent is missing is shown at the top. */
export function flattenTree(nodes: readonly SiteNode[]): TreeRow[] {
  const known = new Set(nodes.map((n) => n.id));
  const rows: TreeRow[] = [];
  const seen = new Set<string>();

  const walk = (parentId: string | null, depth: number) => {
    const kids = childrenOf(nodes, parentId);
    kids.forEach((node, index) => {
      if (seen.has(node.id)) return;
      seen.add(node.id);
      rows.push({ node, depth, index, siblings: kids.length });
      walk(node.id, depth + 1);
    });
  };

  walk(null, 0);
  // Orphans (their parent is not in the list) are shown at the top level so nothing disappears.
  for (const n of nodes.filter((x) => x.parentId && !known.has(x.parentId))) {
    if (!seen.has(n.id)) {
      seen.add(n.id);
      rows.push({ node: n, depth: 0, index: 0, siblings: 1 });
      walk(n.id, 1);
    }
  }
  return rows;
}

/** The node and everything under it: a node cannot be moved into any of these. */
export function subtreeIds(nodes: readonly SiteNode[], id: string): Set<string> {
  const out = new Set<string>([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const n of nodes) {
      if (n.parentId && out.has(n.parentId) && !out.has(n.id)) {
        out.add(n.id);
        grew = true;
      }
    }
  }
  return out;
}

/** The label of a node with its path: "Plant 1 › Line 3 › Panel A". */
export function nodePath(nodes: readonly SiteNode[], id: string | null | undefined): string {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const names: string[] = [];
  let current = id ? byId.get(id) : undefined;
  let guard = 0;
  while (current && guard++ < 20) {
    names.unshift(current.name);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return names.join(' › ');
}

/** Machines at or under a node, for the count beside it. */
export function machinesUnder(nodes: readonly SiteNode[], id: string): number {
  const ids = subtreeIds(nodes, id);
  return nodes.filter((n) => ids.has(n.id)).reduce((sum, n) => sum + n.machineCount, 0);
}

/** A site in the list, every field present. */
export interface SiteRow {
  id: string;
  name: string;
  city: string | null;
  address: string | null;
  accountId: string | null;
  accountName: string | null;
  geoLat: number | null;
  geoLng: number | null;
  nodeCount: number;
  machineCount: number;
  /** The average of the machines' cached scores; null when none is scored. */
  averageHealth: number | null;
  atRiskMachines: number;
}

export function toSiteRow(s: AssetSiteDto): SiteRow {
  return {
    id: s.id ?? '',
    name: s.name ?? '',
    city: s.city ?? null,
    address: s.address ?? null,
    accountId: s.accountId ?? null,
    accountName: s.accountName ?? null,
    geoLat: s.geoLat ?? null,
    geoLng: s.geoLng ?? null,
    nodeCount: s.nodeCount ?? 0,
    machineCount: s.machineCount ?? 0,
    averageHealth: s.averageHealth ?? null,
    atRiskMachines: s.atRiskMachines ?? 0,
  };
}

/** A site the free-text names suggest, every field present. */
export interface SiteProposal {
  key: string;
  name: string;
  city: string | null;
  accountName: string | null;
  machineCount: number;
  spellings: string[];
}

export function toProposal(p: SiteBackfillProposalDto): SiteProposal {
  return {
    key: p.key ?? '',
    name: p.name ?? '',
    city: p.city ?? null,
    accountName: p.accountName ?? null,
    machineCount: p.machineCount ?? 0,
    spellings: p.spellings ?? [],
  };
}

/** One machine's cached score and the band it falls in. */
export interface MachineHealth {
  score: number | null;
  band: AssetHealthBand | null;
}

/** The health roll-up of a site, every field present. */
export interface SiteSummaryView {
  machines: number;
  scored: number;
  averageHealth: number | null;
  good: number;
  watch: number;
  atRisk: number;
  atRiskParts: number;
  migrationValueInPaise: number;
  amcCovered: number;
  amcCoverPercent: number;
  machinesInAlarm: number;
  openAlarmTickets: number;
  /** Each machine's score and band, by machine id. */
  byMachine: Map<string, MachineHealth>;
}

export function toSummary(d: AssetSiteSummaryDto): SiteSummaryView {
  return {
    machines: d.machines ?? 0,
    scored: d.scored ?? 0,
    averageHealth: d.averageHealth ?? null,
    good: d.good ?? 0,
    watch: d.watch ?? 0,
    atRisk: d.atRisk ?? 0,
    atRiskParts: d.atRiskParts ?? 0,
    migrationValueInPaise: d.migrationValueInPaise ?? 0,
    amcCovered: d.amcCovered ?? 0,
    amcCoverPercent: d.amcCoverPercent ?? 0,
    machinesInAlarm: d.machinesInAlarm ?? 0,
    openAlarmTickets: d.openAlarmTickets ?? 0,
    byMachine: new Map(
      (d.machineRows ?? []).map((m) => [
        m.id ?? '',
        { score: m.score ?? null, band: m.band ?? null },
      ]),
    ),
  };
}

/** Paise to rupees for the compact money formatter. */
export function paiseToRupees(paise: number): number {
  return paise / 100;
}

/** A file name for the saved PDF: "site-health-Pune-plant.pdf". */
export function pdfFileName(siteName: string): string {
  const safe = siteName.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  return `site-health-${safe || 'site'}.pdf`;
}
