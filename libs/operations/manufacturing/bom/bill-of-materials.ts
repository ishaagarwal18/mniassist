import { grantedPolicy } from '@autoreach/core/auth/permission';
import { PermissionService } from '@abp/ng.core';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  BillOfMaterialDto,
  BillOfMaterialService,
  BomStatus,
  BomType,
  CreateBillOfMaterialDto,
  RoutingStage,
} from '@autoreach/api/manufacturing';
import { ArButton } from '@autoreach/ui/button';
import { ArBanner } from '@autoreach/ui/banner';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArChip, ChipTone } from '@autoreach/ui/chip';
import { ArStatTile } from '@autoreach/ui/stat-tile';
import { ArGrid } from '@autoreach/ui/grid';
import { GridModule } from '@syncfusion/ej2-angular-grids';

@Component({
  standalone: true,
  selector: 'ar-bill-of-materials',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ArTopbar,
    ArBanner,
    ArButton,
    ArChip,
    ArStatTile,
    ArGrid,
    GridModule,
    RouterLink,
  ],
  template: `
    <ar-topbar
      help="Every bill of materials: the components and quantities that go into each product you make."
      title="Bill of materials (BOM)"
      subtitle="Multi-level product structures, component routing, scrap allowances & costing"
    >
      @if (canCreate()) {
        <a ar-button variant="primary" routerLink="/manufacturing/bom/new">+ Create New BOM</a>
      }
    </ar-topbar>

    <div class="page-content">
      @if (loadError(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      <!-- Executive KPI Strip -->
      <section class="kpi-grid" aria-label="BOM Executive Overview">
        <ar-stat-tile
          label="Total BOM Structures"
          [value]="allBoms().length"
          note="Configured assemblies and parts"
        />
        <ar-stat-tile
          label="Active Production BOMs"
          [value]="activeCount()"
          tone="good"
          note="Released for shop floor manufacturing"
        />
        <ar-stat-tile
          label="Draft / Engineering"
          [value]="draftCount()"
          tone="amber"
          note="Prototype qualification phase"
        />
        <ar-stat-tile
          label="Avg Unit Cost"
          [value]="'₹' + (avgUnitCost() / 100 | number: '1.2-2')"
          tone="teal"
          note="Weighted component scrap factored"
        />
      </section>

      <!-- Filter Bar Card -->
      <section class="filter-card">
        <div class="search-box">
          <input
            type="search"
            class="ar-field__input"
            placeholder="Search BOM #, Part #, Finished Good Description..."
            [ngModel]="filterQuery()"
            (ngModelChange)="filterQuery.set($event)"
          />
        </div>
        <div class="filter-chips">
          <button
            type="button"
            class="chip-filter"
            [class.active]="selectedStatus() === null"
            (click)="selectedStatus.set(null)"
          >
            All BOMs ({{ allBoms().length }})
          </button>
          <button
            type="button"
            class="chip-filter"
            [class.active]="selectedStatus() === BomStatus.Active"
            (click)="selectedStatus.set(BomStatus.Active)"
          >
            Active
          </button>
          <button
            type="button"
            class="chip-filter"
            [class.active]="selectedStatus() === BomStatus.Draft"
            (click)="selectedStatus.set(BomStatus.Draft)"
          >
            Draft
          </button>
          <button
            type="button"
            class="chip-filter"
            [class.active]="selectedStatus() === BomStatus.Obsolete"
            (click)="selectedStatus.set(BomStatus.Obsolete)"
          >
            Obsolete
          </button>
        </div>
      </section>

      <!-- BOM Table adhering to modern-web-guidance responsive-table -->
      <section class="table-card">
        <ejs-grid
          arGrid="bill-of-materials"
          [arGridSearch]="false"
          [dataSource]="filteredBoms()"
          aria-label="Bill of Materials Catalogue"
        >
          <e-columns>
            <e-column field="bomNumber" headerText="BOM Number" width="125">
              <ng-template #template let-b>
                <div class="cell-main">
                  <a class="code-link" [routerLink]="['/manufacturing/bom', b.id]">{{
                    b.bomNumber
                  }}</a>
                  <span class="sub-text">{{ b.creationTime | date: 'mediumDate' }}</span>
                </div>
              </ng-template>
            </e-column>
            <e-column
              field="finishedGoodPartNumber"
              headerText="Finished Good & Description"
              width="195"
            >
              <ng-template #template let-b>
                <div class="cell-main">
                  <strong class="font-medium">{{ b.finishedGoodPartNumber }}</strong>
                  <span class="sub-text">{{ b.finishedGoodDescription }}</span>
                </div>
              </ng-template>
            </e-column>
            <e-column field="revisionCode" headerText="Revision" width="90">
              <ng-template #template let-b>
                <span class="badge-rev">{{ b.revisionCode }}</span>
              </ng-template>
            </e-column>
            <e-column field="bomType" headerText="Type" width="125">
              <ng-template #template let-b>
                <ar-chip [tone]="b.bomType === BomType.Manufacturing ? 'teal' : 'neutral'">
                  {{ b.bomType === BomType.Manufacturing ? 'Manufacturing' : 'Engineering' }}
                </ar-chip>
              </ng-template>
            </e-column>
            <e-column headerText="Components" textAlign="Right" width="105">
              <ng-template #template let-b>
                <span class="font-mono"
                  >{{ b.items.length }} part{{ b.items.length === 1 ? '' : 's' }}</span
                >
              </ng-template>
            </e-column>
            <e-column
              field="totalEstimatedCostInPaise"
              headerText="Est. Cost / Unit"
              textAlign="Right"
              width="130"
            >
              <ng-template #template let-b>
                <div class="font-mono">
                  <strong>₹{{ b.totalEstimatedCostInPaise / 100 | number: '1.2-2' }}</strong>
                  <span class="sub-text block">/ {{ b.finishedGoodUom }}</span>
                </div>
              </ng-template>
            </e-column>
            <e-column field="status" headerText="Status" width="105">
              <ng-template #template let-b>
                <ar-chip [tone]="bomTone(b.status)" [dot]="b.status === BomStatus.Active">
                  {{ bomLabel(b.status) }}
                </ar-chip>
              </ng-template>
            </e-column>
            <e-column headerText="Actions" width="170">
              <ng-template #template let-b>
                <div class="action-buttons">
                  <button
                    ar-button
                    variant="primary"
                    *ngIf="b.status === BomStatus.Active && canCreateWo()"
                    (click)="createWorkOrderFromBom(b)"
                  >
                    Create WO
                  </button>
                  <button
                    ar-button
                    variant="ghost"
                    *ngIf="b.status === BomStatus.Draft && canUpdate()"
                    (click)="activateBom(b)"
                  >
                    Activate
                  </button>
                  <a ar-button variant="ghost" [routerLink]="['/manufacturing/bom', b.id]">View</a>
                </div>
              </ng-template>
            </e-column>
          </e-columns>
        </ejs-grid>
      </section>
    </div>
  `,
  styles: [
    `
      @use 'breakpoints' as bp;
      :host {
        display: block;
        padding-bottom: 3rem;
      }

      .page-content {
        padding: var(--ar-space-6) var(--ar-space-8);
        display: flex;
        flex-direction: column;
        gap: var(--ar-space-5);
        max-width: var(--ar-page-wide);
        margin: 0 auto;
        width: 100%;
        box-sizing: border-box;
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: var(--ar-space-4);
      }

      .filter-card {
        background: var(--ar-white);
        border: 1px solid var(--ar-line-200);
        border-radius: var(--ar-radius-card, 10px);
        padding: var(--ar-space-4) var(--ar-space-5);
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--ar-space-4);
        box-shadow: var(--ar-shadow-card, 0 1px 3px rgba(0, 0, 0, 0.05));
      }

      .search-box {
        flex: 1;
        min-width: 260px;
      }

      .filter-chips {
        display: flex;
        gap: var(--ar-space-2);
        flex-wrap: wrap;
      }

      .chip-filter {
        padding: var(--ar-space-1h) var(--ar-space-3h);
        font-size: 0.8rem;
        border-radius: var(--ar-radius-pill);
        border: 1px solid var(--ar-line-200);
        background: var(--ar-bg-50);
        color: var(--ar-ink-700);
        cursor: pointer;
        font-weight: 500;
        transition: all 0.15s ease;
      }

      .chip-filter:hover {
        background: var(--ar-white);
        border-color: var(--ar-blue-500);
      }

      .chip-filter.active {
        background: var(--ar-inverse-bg);
        color: var(--ar-inverse-fg);
        border-color: var(--ar-inverse-bg);
      }

      .table-card {
        background: var(--ar-white);
        border: 1px solid var(--ar-line-200);
        border-radius: var(--ar-radius-card, 10px);
        box-shadow: var(--ar-shadow-card, 0 1px 3px rgba(0, 0, 0, 0.05));
        overflow: hidden;
      }

      .ar-table-responsive {
        overflow-x: auto;
      }

      .ar-table {
        width: 100%;
        border-collapse: collapse;
        text-align: left;
        font-size: 0.875rem;

        thead th {
          position: sticky;
          top: 0;
          background: var(--ar-bg-50);
          color: var(--ar-ink-700);
          font-weight: 600;
          padding: var(--ar-space-3) var(--ar-space-4);
          border-bottom: 1px solid var(--ar-line-200);
          white-space: nowrap;
          z-index: 1;
        }

        tbody td {
          padding: var(--ar-space-3) var(--ar-space-4);
          border-bottom: 1px solid var(--ar-line-200);
          color: var(--ar-ink-900);
          vertical-align: middle;
        }

        tbody tr:last-child td {
          border-bottom: none;
        }

        tbody tr:hover {
          background: var(--ar-bg-50);
        }

        tbody tr.selected {
          background: var(--ar-info-100);
        }
      }

      .cell-main {
        display: flex;
        flex-direction: column;
        gap: var(--ar-space-0h);
      }

      .code-link {
        font-family: var(--ar-font-mono, monospace);
        font-weight: 600;
        color: var(--ar-blue-600);
        cursor: pointer;
        text-decoration: none;
      }

      .code-link:hover {
        text-decoration: underline;
      }

      .sub-text {
        font-size: 0.75rem;
        color: var(--ar-ink-500);
      }

      .badge-rev {
        font-size: 0.75rem;
        background: var(--ar-bg-100);
        padding: var(--ar-space-0h) var(--ar-space-1h);
        border-radius: var(--ar-radius-xs);
        font-weight: 600;
        color: var(--ar-ink-700);
      }

      .badge-sub {
        font-size: 0.7rem;
        background: var(--ar-blue-100);
        color: var(--ar-blue-700);
        padding: 1px var(--ar-space-1h);
        border-radius: var(--ar-radius-xs);
        margin-left: var(--ar-space-1h);
      }

      .badge-stage {
        font-size: 0.75rem;
        background: var(--ar-bg-100);
        padding: var(--ar-space-0h) var(--ar-space-2);
        border-radius: var(--ar-radius-xs);
        font-weight: 500;
        color: var(--ar-ink-700);
      }

      .action-buttons {
        display: flex;
        gap: var(--ar-space-1h);
        justify-content: flex-end;
      }

      .dialog-body {
        padding: var(--ar-space-2) 0;
        display: flex;
        flex-direction: column;
        gap: var(--ar-space-4);
      }

      .meta-row {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        padding-bottom: var(--ar-space-3);
        border-bottom: 1px solid var(--ar-line-200);
      }

      .assembly-name {
        margin: var(--ar-space-1) 0 var(--ar-space-0h);
        font: 600 1.15rem var(--ar-font-sans);
        color: var(--ar-ink-900);
      }

      .cost-summary-box {
        display: flex;
        justify-content: space-between;
        background: var(--ar-green-100);
        border: 1px solid var(--ar-green-200);
        padding: var(--ar-space-3h) var(--ar-space-5);
        border-radius: var(--ar-radius-inset);
      }

      .box-label {
        font-size: 0.75rem;
        color: var(--ar-green-600);
        text-transform: uppercase;
        font-weight: 600;
        letter-spacing: 0.03em;
      }

      .cost-val,
      .parts-val {
        margin: var(--ar-space-1) 0 0;
        color: var(--ar-green-600);
        font-weight: 700;
      }

      .section-heading {
        margin: 0;
        font: 600 1rem var(--ar-font-sans);
        color: var(--ar-ink-900);
      }

      .form-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: var(--ar-space-3);
      }
      @include bp.small {
        .form-grid {
          grid-template-columns: minmax(0, 1fr);
        }
      }

      .full-width {
        grid-column: 1 / -1;
      }

      .uom-field-group {
        display: flex;
        gap: var(--ar-space-2);
      }

      .uom-input {
        max-width: 90px;
      }

      .table-input {
        padding: var(--ar-space-1) var(--ar-space-2);
        font-size: 0.8rem;
        height: 30px;
      }

      .input-sm {
        padding: var(--ar-space-0h) var(--ar-space-1h);
      }

      .input-xs {
        max-width: 70px;
      }

      .dialog-actions {
        display: flex;
        justify-content: flex-end;
        gap: var(--ar-space-2);
        margin-top: var(--ar-space-2);
      }

      .empty-state {
        text-align: center;
        padding: var(--ar-space-10);
        color: var(--ar-ink-400);
      }

      .font-mono {
        font-family: var(--ar-font-mono, monospace);
      }

      .font-medium {
        font-weight: 500;
      }

      .text-muted {
        color: var(--ar-ink-400);
      }

      .text-right {
        text-align: right !important;
      }

      .block {
        display: block;
      }
    `,
  ],
})
export class BillOfMaterialsComponent {
  private readonly permissionGate = inject(PermissionService);
  protected readonly canCreate = grantedPolicy(
    'AutoReach.BillOfMaterials.Create',
    this.permissionGate,
  );
  protected readonly canUpdate = grantedPolicy(
    'AutoReach.BillOfMaterials.Update',
    this.permissionGate,
  );
  protected readonly canCreateWo = grantedPolicy(
    'AutoReach.WorkOrders.Create',
    this.permissionGate,
  );
  private readonly router = inject(Router);
  private readonly bomService = inject(BillOfMaterialService);

  readonly BomType = BomType;
  readonly BomStatus = BomStatus;
  readonly RoutingStage = RoutingStage;

  readonly allBoms = signal<BillOfMaterialDto[]>([]);
  readonly loadError = signal<string | null>(null);
  readonly filterQuery = signal<string>('');
  readonly selectedStatus = signal<BomStatus | null>(null);

  readonly selectedBom = signal<BillOfMaterialDto | null>(null);
  readonly showCreateModal = signal<boolean>(false);

  // New BOM form
  newBom: {
    finishedGoodPartNumber: string;
    finishedGoodDescription: string;
    revisionCode: string;
    finishedGoodUom: string;
    baseQuantity: number;
    bomType: BomType;
    items: Array<{
      componentPartNumber: string;
      componentDescription: string;
      quantityPerUnit: number;
      unitOfMeasure: string;
      scrapPercentage: number;
      routingStage: RoutingStage;
      unitCostRupees: number;
    }>;
  } = {
    finishedGoodPartNumber: '',
    finishedGoodDescription: '',
    revisionCode: 'Rev A',
    finishedGoodUom: 'NOS',
    baseQuantity: 1,
    bomType: BomType.Manufacturing,
    items: [
      {
        componentPartNumber: '',
        componentDescription: '',
        quantityPerUnit: 1,
        unitOfMeasure: 'NOS',
        scrapPercentage: 2,
        routingStage: RoutingStage.Machining,
        unitCostRupees: 1000,
      },
    ],
  };

  readonly filteredBoms = computed(() => {
    let list = this.allBoms();
    const q = this.filterQuery().toLowerCase().trim();
    const s = this.selectedStatus();

    if (s !== null) {
      list = list.filter((x) => x.status === s);
    }

    if (q) {
      list = list.filter(
        (x) =>
          x.bomNumber.toLowerCase().includes(q) ||
          x.finishedGoodPartNumber.toLowerCase().includes(q) ||
          x.finishedGoodDescription.toLowerCase().includes(q),
      );
    }

    return list;
  });

  readonly activeCount = computed(
    () => this.allBoms().filter((x) => x.status === BomStatus.Active).length,
  );

  readonly draftCount = computed(
    () => this.allBoms().filter((x) => x.status === BomStatus.Draft).length,
  );

  readonly avgUnitCost = computed(() => {
    const list = this.allBoms();
    if (list.length === 0) return 0;
    return list.reduce((acc, b) => acc + b.totalEstimatedCostInPaise, 0) / list.length;
  });

  constructor() {
    this.loadData();
  }

  loadData() {
    this.bomService.getList({ maxResultCount: 500 }).subscribe({
      next: (res) => this.allBoms.set(res?.items ?? []),
      error: (e: unknown) =>
        this.loadError.set(readApiError(e, 'The bills of materials could not be loaded.')),
    });
  }

  viewBom(b: BillOfMaterialDto) {
    this.selectedBom.set(b);
  }

  activateBom(b: BillOfMaterialDto) {
    const updated: BillOfMaterialDto = { ...b, status: BomStatus.Active };
    if (b.id) {
      // Shown as active once the server agrees; the app-wide toast shows a refusal.
      this.bomService.activate(b.id).subscribe({
        next: (saved) => {
          this.updateInState(saved);
          if (this.selectedBom()?.id === b.id) this.selectedBom.set(saved);
        },
      });
      return;
    }
    this.updateInState(updated);
    if (this.selectedBom()?.id === b.id) {
      this.selectedBom.set(updated);
    }
  }

  createWorkOrderFromBom(b: BillOfMaterialDto) {
    this.router.navigate(['/manufacturing/work-orders/new'], {
      queryParams: {
        bomId: b.id,
        partNumber: b.finishedGoodPartNumber,
        description: b.finishedGoodDescription,
      },
    });
  }

  openCreateModal() {
    this.newBom = {
      finishedGoodPartNumber: '',
      finishedGoodDescription: '',
      revisionCode: 'Rev A',
      finishedGoodUom: 'NOS',
      baseQuantity: 1,
      bomType: BomType.Manufacturing,
      items: [
        {
          componentPartNumber: '',
          componentDescription: '',
          quantityPerUnit: 1,
          unitOfMeasure: 'NOS',
          scrapPercentage: 2,
          routingStage: RoutingStage.Machining,
          unitCostRupees: 1000,
        },
      ],
    };
    this.showCreateModal.set(true);
  }

  addItem() {
    this.newBom.items = [
      ...this.newBom.items,
      {
        componentPartNumber: '',
        componentDescription: '',
        quantityPerUnit: 1,
        unitOfMeasure: 'NOS',
        scrapPercentage: 1,
        routingStage: RoutingStage.Assembly,
        unitCostRupees: 500,
      },
    ];
  }

  removeItem(target: number | any) {
    if (this.newBom.items.length > 1) {
      if (typeof target === 'number') {
        this.newBom.items = this.newBom.items.filter((_, idx) => idx !== target);
      } else {
        this.newBom.items = this.newBom.items.filter((item) => item !== target);
      }
    }
  }

  private updateInState(updated: BillOfMaterialDto) {
    this.allBoms.update((list) => list.map((x) => (x.id === updated.id ? updated : x)));
  }

  stageLabel(stage: RoutingStage): string {
    switch (stage) {
      case RoutingStage.MaterialKitting:
        return 'Kitting';
      case RoutingStage.Machining:
        return 'Machining';
      case RoutingStage.Fabrication:
        return 'Fabrication';
      case RoutingStage.HeatTreatment:
        return 'Heat Treatment';
      case RoutingStage.Assembly:
        return 'Assembly';
      case RoutingStage.FinalTesting:
        return 'Testing';
      case RoutingStage.FinishedGoodsReceipt:
        return 'Receipt';
      default:
        return 'General';
    }
  }

  bomTone(status: BomStatus): ChipTone {
    switch (status) {
      case BomStatus.Active:
        return 'good';
      case BomStatus.Draft:
        return 'amber';
      case BomStatus.Obsolete:
        return 'bad';
      default:
        return 'neutral';
    }
  }

  bomLabel(status: BomStatus): string {
    switch (status) {
      case BomStatus.Active:
        return 'Active';
      case BomStatus.Draft:
        return 'Draft';
      case BomStatus.Obsolete:
        return 'Obsolete';
      default:
        return 'Draft';
    }
  }
}
