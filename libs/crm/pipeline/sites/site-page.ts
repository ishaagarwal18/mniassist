import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AssetNodeKind } from '@autoreach/api/pipeline/asset-node-kind.enum';
import { AssetSiteService } from '@autoreach/api/pipeline/asset-site.service';
import { InstalledAssetService } from '@autoreach/api/pipeline/installed-asset.service';
import type { InstalledAssetDto } from '@autoreach/api/pipeline/models';
import { inrCompact } from '@autoreach/core/util/format';
import { bandLabel, bandTone } from '../machine/machine-overview.logic';
import { savePdf } from '../machine/machine-qr.logic';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArBanner, ArButton, ArChip, ArState } from '@autoreach/ui';
import {
  flattenTree,
  kindText,
  machinesUnder,
  NODE_KINDS,
  nodePath,
  subtreeIds,
  type MachineHealth,
  paiseToRupees,
  pdfFileName,
  type SiteNode,
  type SiteSummaryView,
  type SiteView,
  suggestedChildKind,
  toSiteView,
  toSummary,
} from './sites.logic';

/** Selection in the tree: a node, or the machines of the site that sit in no node yet. */
type Selected = { kind: 'node'; id: string } | { kind: 'loose' };

/**
 * Asset twin, one site. The area → line → cell → panel tree on the left, the machines of the selected node on the right.
 */
@Component({
  selector: 'ar-site-page',
  imports: [ArTopbar, ArButton, ArBanner, ArChip, ArState, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './site-page.html',
  styleUrl: './site-page.scss',
})
export class ArSitePage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AssetSiteService);
  private readonly assetsApi = inject(InstalledAssetService);
  private readonly toasts = inject(ToastService);
  private readonly dialogs = inject(ConfirmService);
  private readonly permissions = inject(PermissionService);

  protected readonly canManage = grantedPolicy(
    'AutoReach.InstalledBase.Sites.Manage',
    this.permissions,
  );

  protected readonly kinds = NODE_KINDS;
  protected readonly kindText = kindText;

  private readonly siteId = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly tree = signal<SiteView | null>(null);
  protected readonly summary = signal<SiteSummaryView | null>(null);
  protected readonly bandLabel = bandLabel;
  protected readonly bandTone = bandTone;
  protected readonly migrationValue = computed(() =>
    inrCompact(paiseToRupees(this.summary()?.migrationValueInPaise ?? 0)),
  );
  protected readonly selected = signal<Selected>({ kind: 'loose' });

  protected readonly nodes = computed(() => this.tree()?.nodes ?? []);
  protected readonly rows = computed(() => flattenTree(this.nodes()));

  /** The machines shown on the right: those in the selected node, or those in none. */
  protected readonly shownMachines = computed(() => {
    const sel = this.selected();
    const all = this.tree()?.machines ?? [];
    return sel.kind === 'node'
      ? all.filter((m) => m.nodeId === sel.id)
      : all.filter((m) => !m.nodeId);
  });

  protected readonly selectedNode = computed<SiteNode | null>(() => {
    const sel = this.selected();
    return sel.kind === 'node' ? (this.nodes().find((n) => n.id === sel.id) ?? null) : null;
  });

  protected readonly selectedTitle = computed(() => {
    const node = this.selectedNode();
    return node ? nodePath(this.nodes(), node.id) : 'Not in any area yet';
  });

  /** Places a node may be moved to: not itself, not anything under it. */
  protected readonly moveTargets = computed(() => {
    const node = this.selectedNode();
    if (!node) return [];
    const blocked = subtreeIds(this.nodes(), node.id);
    return this.rows()
      .filter((r) => !blocked.has(r.node.id))
      .map((r) => ({ id: r.node.id, label: '— '.repeat(r.depth) + r.node.name }));
  });

  // Add / rename form
  protected readonly nodeForm = signal<{
    mode: 'add' | 'rename';
    name: string;
    kind: AssetNodeKind;
  } | null>(null);

  // Finding a machine to place here
  protected readonly finding = signal('');
  protected readonly found = signal<InstalledAssetDto[]>([]);

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [tree, summary] = await Promise.all([
        firstValueFrom(this.api.getTree(this.siteId)),
        firstValueFrom(this.api.getSummary({ siteId: this.siteId })),
      ]);
      this.tree.set(toSiteView(tree));
      this.summary.set(toSummary(summary));
    } catch (e) {
      this.error.set(readApiError(e, 'The site could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected scoreOf(machineId: string): MachineHealth | null {
    return this.summary()?.byMachine.get(machineId) ?? null;
  }

  protected async sharePdf(): Promise<void> {
    const name = this.tree()?.name ?? 'site';
    this.busy.set(true);
    try {
      savePdf(await firstValueFrom(this.api.exportPdf({ siteId: this.siteId })), pdfFileName(name));
    } catch (e) {
      this.toasts.error(readApiError(e, 'The PDF could not be made.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected selectNode(id: string): void {
    this.selected.set({ kind: 'node', id });
    this.nodeForm.set(null);
  }

  protected selectLoose(): void {
    this.selected.set({ kind: 'loose' });
    this.nodeForm.set(null);
  }

  protected isSelected(id: string): boolean {
    const s = this.selected();
    return s.kind === 'node' && s.id === id;
  }

  protected looseCount(): number {
    return (this.tree()?.machines ?? []).filter((m) => !m.nodeId).length;
  }

  protected totalUnder(id: string): number {
    return machinesUnder(this.nodes(), id);
  }

  protected startAdd(underSelected: boolean): void {
    const parent = underSelected ? this.selectedNode() : null;
    this.nodeForm.set({
      mode: 'add',
      name: '',
      kind: suggestedChildKind(parent ? parent.kind : null),
    });
  }

  protected startRename(): void {
    const node = this.selectedNode();
    if (node) this.nodeForm.set({ mode: 'rename', name: node.name, kind: node.kind });
  }

  protected patchForm(p: Partial<{ name: string; kind: AssetNodeKind }>): void {
    this.nodeForm.update((f) => (f ? { ...f, ...p } : f));
  }

  protected async saveNode(addUnderSelected: boolean): Promise<void> {
    const f = this.nodeForm();
    if (!f) return;
    if (!f.name.trim()) {
      this.toasts.warning('Give it a name.');
      return;
    }
    this.busy.set(true);
    try {
      if (f.mode === 'add') {
        const parentId = addUnderSelected ? (this.selectedNode()?.id ?? null) : null;
        const created = await firstValueFrom(
          this.api.createNode({ siteId: this.siteId, parentId, name: f.name.trim(), kind: f.kind }),
        );
        this.selected.set({ kind: 'node', id: created.id ?? '' });
      } else {
        const node = this.selectedNode();
        if (node) {
          await firstValueFrom(this.api.updateNode(node.id, { name: f.name.trim(), kind: f.kind }));
        }
      }
      this.nodeForm.set(null);
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The change could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }

  /** Whether the open "add" form puts the new node under the selected one (false: at the top of the site). */
  protected readonly addUnderSelected = signal(true);

  protected add(underSelected: boolean): void {
    this.addUnderSelected.set(underSelected && !!this.selectedNode());
    this.startAdd(this.addUnderSelected());
  }

  protected async moveBy(delta: -1 | 1): Promise<void> {
    const row = this.rows().find((r) => r.node.id === this.selectedNode()?.id);
    if (!row) return;
    await this.move(row.node.parentId ?? null, row.index + delta);
  }

  protected async moveUnder(target: string): Promise<void> {
    if (!target) return;
    await this.move(target === 'top' ? null : target, null);
  }

  private async move(parentId: string | null, position: number | null): Promise<void> {
    const node = this.selectedNode();
    if (!node) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.moveNode(node.id, { parentId, position }));
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The node could not be moved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async removeNode(): Promise<void> {
    const node = this.selectedNode();
    if (!node) return;
    const ok = await this.dialogs.confirm({
      title: `Delete ${node.name}?`,
      message: 'Only an empty node can be deleted: move its machines and child nodes first.',
      confirmText: 'Delete',
    });
    if (!ok) return;
    try {
      await firstValueFrom(this.api.deleteNode(node.id));
      this.selected.set({ kind: 'loose' });
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The node could not be deleted.'));
    }
  }

  protected async placeMachine(assetId: string, nodeId: string | null): Promise<void> {
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.placeAsset({ assetId, siteId: this.siteId, nodeId }));
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The machine could not be moved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async removeMachine(assetId: string): Promise<void> {
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.placeAsset({ assetId, siteId: null, nodeId: null }));
      await this.load();
    } catch (e) {
      this.toasts.error(readApiError(e, 'The machine could not be taken out.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async findMachines(text: string): Promise<void> {
    this.finding.set(text);
    if (text.trim().length < 2) {
      this.found.set([]);
      return;
    }
    try {
      const page = await firstValueFrom(
        this.assetsApi.getList({ filter: text.trim(), maxResultCount: 8, skipCount: 0 }),
      );
      const here = new Set((this.tree()?.machines ?? []).map((m) => m.id));
      this.found.set((page.items ?? []).filter((a) => !here.has(a.id ?? '')));
    } catch (e) {
      this.toasts.error(readApiError(e, 'The machines could not be searched.'));
    }
  }

  protected async addFound(a: InstalledAssetDto): Promise<void> {
    const sel = this.selected();
    if (!a.id) return;
    await this.placeMachine(a.id, sel.kind === 'node' ? sel.id : null);
    this.found.update((list) => list.filter((x) => x.id !== a.id));
  }
}
