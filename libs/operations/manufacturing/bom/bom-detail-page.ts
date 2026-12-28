import { PermissionService } from '@abp/ng.core';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { CommonModule, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  BillOfMaterialDto,
  BillOfMaterialService,
  BomStatus,
  RoutingStage,
} from '@autoreach/api/manufacturing';
import { ArBanner, ArButton, ArCard, ArChip, ChipTone, ArState } from '@autoreach/ui';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArGrid } from '@autoreach/ui/grid';
import { GridModule } from '@syncfusion/ej2-angular-grids';

@Component({
  selector: 'ar-bom-detail-page',
  imports: [
    ArState,
    CommonModule,
    DecimalPipe,
    ArTopbar,
    ArBanner,
    ArButton,
    ArCard,
    ArChip,
    ArGrid,
    GridModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      help="One bill of materials: its full component explosion, cost roll-up and the work orders that use it."
      [title]="
        bom() ? 'BOM: ' + bom()!.bomNumber + ' (' + bom()!.revisionCode + ')' : 'Bill of Materials'
      "
      subtitle="Assembly breakdown, multi-level component explosion, cost roll-up and routing stages"
    >
      <button ar-button variant="ghost" (click)="back()">Back to BOM registry</button>
    </ar-topbar>

    <div class="page-container ar-scroll">
      @if (loading()) {
        <ar-state [loading]="true" what="Bill of Materials specifications" />
      } @else if (bom(); as b) {
        <!-- Assembly Metadata Card -->
        <ar-card>
          <div class="meta-row">
            <div>
              <span class="meta-label">Assembly Part Number</span>
              <h3 class="assembly-name">
                {{ b.finishedGoodPartNumber }} — {{ b.finishedGoodDescription }}
              </h3>
              <p class="sub-text">
                Base Quantity: {{ b.baseQuantity }} {{ b.finishedGoodUom }} | Revision:
                {{ b.revisionCode }} | Type: {{ b.bomType }}
              </p>
              @if (b.remarks) {
                <p class="remarks-text"><em>Engineering notes:</em> {{ b.remarks }}</p>
              }
            </div>
            <div class="meta-status">
              <ar-chip [tone]="bomTone(b.status)">{{ bomLabel(b.status) }}</ar-chip>
            </div>
          </div>

          <div class="cost-summary-box">
            <div>
              <span class="box-label">Total Computed Unit Cost</span>
              <h3 class="cost-val">₹{{ b.totalEstimatedCostInPaise / 100 | number: '1.2-2' }}</h3>
            </div>
            <div>
              <span class="box-label">Assembly Scale</span>
              <h4 class="parts-val">{{ b.items.length }} configured parts</h4>
            </div>
            <div>
              <span class="box-label">Created Date</span>
              <h4 class="parts-val">{{ b.creationTime | date: 'mediumDate' }}</h4>
            </div>
          </div>
        </ar-card>

        <!-- Multi-Level Component Explosion Grid -->
        <div class="mt-4">
          <ar-card heading="Multi-Level Component Explosion">
            <ejs-grid
              arGrid="bom-component-explosion-page"
              [dataSource]="b.items"
              aria-label="Component Explosion Table"
            >
              <e-columns>
                <e-column field="itemSequence" headerText="Seq" width="70">
                  <ng-template #template let-item>
                    <span class="font-mono text-muted">{{ item.itemSequence }}</span>
                  </ng-template>
                </e-column>
                <e-column field="componentPartNumber" headerText="Part Number" width="180">
                  <ng-template #template let-item>
                    <span class="font-mono">
                      <strong>{{ item.componentPartNumber }}</strong>
                      <span class="badge-sub" *ngIf="item.isSubAssembly">Sub-Assy</span>
                    </span>
                  </ng-template>
                </e-column>
                <e-column
                  field="componentDescription"
                  headerText="Description"
                  width="240"
                ></e-column>
                <e-column
                  field="quantityPerUnit"
                  headerText="Qty/Unit"
                  width="100"
                  [textAlign]="'Right'"
                >
                  <ng-template #template let-item>
                    <span class="font-mono">{{ item.quantityPerUnit }}</span>
                  </ng-template>
                </e-column>
                <e-column field="unitOfMeasure" headerText="UOM" width="80"></e-column>
                <e-column
                  field="scrapPercentage"
                  headerText="Scrap %"
                  width="100"
                  [textAlign]="'Right'"
                >
                  <ng-template #template let-item>
                    <span class="font-mono text-muted">{{ item.scrapPercentage }}%</span>
                  </ng-template>
                </e-column>
                <e-column headerText="Routing Stage" width="150">
                  <ng-template #template let-item>
                    <span class="badge-stage">{{ stageLabel(item.routingStage) }}</span>
                  </ng-template>
                </e-column>
                <e-column headerText="Unit Rate" width="130" [textAlign]="'Right'">
                  <ng-template #template let-item>
                    <span class="font-mono">
                      ₹{{ item.unitCostInPaise / 100 | number: '1.2-2' }}
                    </span>
                  </ng-template>
                </e-column>
                <e-column headerText="Line Cost" width="140" [textAlign]="'Right'">
                  <ng-template #template let-item>
                    <span class="font-mono font-medium">
                      ₹{{
                        (item.quantityPerUnit *
                          (1 + item.scrapPercentage / 100) *
                          item.unitCostInPaise) /
                          100 | number: '1.2-2'
                      }}
                    </span>
                  </ng-template>
                </e-column>
              </e-columns>
            </ejs-grid>
          </ar-card>
        </div>

        <!-- Footer Actions -->
        <div class="footer-actions">
          <button ar-button variant="ghost" (click)="back()">Back to BOM registry</button>
          <button
            ar-button
            variant="primary"
            *ngIf="b.status === BomStatus.Active && canCreateWo()"
            (click)="generateWorkOrder(b)"
          >
            Generate Work Order
          </button>
          <button
            ar-button
            variant="ghost"
            *ngIf="b.status === BomStatus.Draft && canUpdate()"
            (click)="releaseToProduction(b)"
          >
            Release to Production
          </button>
          @if (canUpdate() && b.status !== BomStatus.Obsolete) {
            <button ar-button variant="ghost" (click)="edit(b)">Edit</button>
          }
          @if (canUpdate() && b.status === BomStatus.Active) {
            <button ar-button variant="ghost" [disabled]="acting()" (click)="obsolete(b)">
              Mark obsolete
            </button>
          }
          @if (canDelete() && b.status === BomStatus.Draft) {
            <button ar-button variant="ghost" [disabled]="acting()" (click)="remove(b)">
              Delete draft
            </button>
          }
        </div>
      } @else {
        <ar-banner tone="bad">{{
          loadError() || 'This bill of materials was not found.'
        }}</ar-banner>
      }
    </div>
  `,
  styles: [
    `
      @use 'breakpoints' as bp;
      .page-container {
        padding: 1.5rem 2rem 3rem;
        max-width: var(--ar-page-default);
      }
      .meta-row {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 1.5rem;
      }
      .meta-label {
        font-size: 0.75rem;
        text-transform: uppercase;
        color: var(--ar-ink-500);
        letter-spacing: 0.05em;
      }
      .assembly-name {
        margin: 0.25rem 0 0.5rem;
        font-size: 1.25rem;
        font-weight: 700;
        color: var(--ar-ink-900);
      }
      .sub-text {
        font-size: 0.8125rem;
        color: var(--ar-ink-600);
        margin: 0;
      }
      .remarks-text {
        font-size: 0.8125rem;
        color: var(--ar-ink-700);
        margin: 0.5rem 0 0;
        background: var(--ar-surface-subtle);
        padding: 0.5rem 0.75rem;
        border-radius: var(--ar-radius-sm);
        border: 1px solid var(--ar-line-200);
      }
      .cost-summary-box {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 1.5rem;
        background: var(--ar-surface-subtle);
        border: 1px solid var(--ar-line-200);
        border-radius: var(--ar-radius-md);
        padding: 1rem 1.25rem;
      }
      @include bp.small {
        .cost-summary-box {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      .box-label {
        display: block;
        font-size: 0.75rem;
        color: var(--ar-ink-500);
        text-transform: uppercase;
        margin-bottom: 0.25rem;
      }
      .cost-val {
        margin: 0;
        font-size: 1.35rem;
        font-weight: 700;
        color: var(--ar-primary-600);
      }
      .parts-val {
        margin: 0;
        font-size: 1.125rem;
        font-weight: 600;
        color: var(--ar-ink-800);
      }
      .badge-sub {
        display: inline-block;
        font-size: 0.75rem;
        background: var(--ar-amber-100);
        color: var(--ar-amber-800);
        padding: 0.125rem 0.375rem;
        border-radius: var(--ar-radius-xs);
        margin-left: 0.375rem;
        text-transform: uppercase;
      }
      .badge-stage {
        display: inline-block;
        font-size: 0.75rem;
        background: var(--ar-surface-subtle);
        border: 1px solid var(--ar-line-200);
        color: var(--ar-ink-800);
        padding: 0.125rem 0.5rem;
        border-radius: var(--ar-radius-xs);
      }
      .font-mono {
        font-family: var(--ar-font-mono);
      }
      .text-muted {
        color: var(--ar-ink-400);
      }
      .footer-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.75rem;
        margin-top: 1.5rem;
        padding-top: 1rem;
        border-top: 1px solid var(--ar-line-200);
      }
      .loading-state {
        padding: 2rem;
        color: var(--ar-ink-500);
      }
    `,
  ],
})
export class ArBomDetailPage implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly bomService = inject(BillOfMaterialService);
  private readonly toasts = inject(ToastService);

  protected readonly BomStatus = BomStatus;
  protected readonly bom = signal<BillOfMaterialDto | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') || '';
    if (id) {
      this.bomService.get(id).subscribe({
        next: (res) => {
          this.bom.set(res);
          this.loading.set(false);
        },
        error: (e: unknown) => {
          this.loadError.set(readApiError(e, 'This bill of materials could not be loaded.'));
          this.loading.set(false);
        },
      });
    } else {
      this.loadError.set('No bill of materials was given.');
      this.loading.set(false);
    }
  }

  back(): void {
    void this.router.navigateByUrl('/manufacturing/bom');
  }

  stageLabel(stage: RoutingStage): string {
    switch (stage) {
      case RoutingStage.MaterialKitting:
        return 'Material Kitting';
      case RoutingStage.Fabrication:
        return 'Fabrication';
      case RoutingStage.Machining:
        return 'Machining';
      case RoutingStage.HeatTreatment:
        return 'Heat Treatment';
      case RoutingStage.Assembly:
        return 'Assembly';
      case RoutingStage.FinalTesting:
        return 'Final Testing';
      case RoutingStage.FinishedGoodsReceipt:
        return 'Finished Goods Receipt';
      default:
        return 'Assembly';
    }
  }

  bomTone(status: BomStatus): ChipTone {
    switch (status) {
      case BomStatus.Active:
        return 'good';
      case BomStatus.Draft:
        return 'amber';
      case BomStatus.Obsolete:
        return 'neutral';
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

  /** Opens the new work order form filled in from this BOM; nothing is saved until it is submitted. */
  generateWorkOrder(bom: BillOfMaterialDto): void {
    void this.router.navigate(['/manufacturing/work-orders/new'], {
      queryParams: {
        bomId: bom.id,
        partNumber: bom.finishedGoodPartNumber,
        description: bom.finishedGoodDescription,
      },
    });
  }

  private readonly dialogs = inject(ConfirmService);
  private readonly permissions = inject(PermissionService);
  protected readonly canCreateWo = grantedPolicy('AutoReach.WorkOrders.Create', this.permissions);
  protected readonly canUpdate = grantedPolicy(
    'AutoReach.BillOfMaterials.Update',
    this.permissions,
  );
  protected readonly canDelete = grantedPolicy(
    'AutoReach.BillOfMaterials.Delete',
    this.permissions,
  );
  protected readonly acting = signal(false);

  edit(bom: BillOfMaterialDto): void {
    void this.router.navigate(['/manufacturing/bom', bom.id, 'edit']);
  }

  /** Retires a released BOM: no new work orders from it, while the old ones keep their record. */
  async obsolete(bom: BillOfMaterialDto): Promise<void> {
    if (
      !(await this.dialogs.confirm({
        title: `Mark ${bom.bomNumber} obsolete?`,
        message:
          'No new work orders can be made from it. Work orders already made from it are kept.',
        confirmText: 'Mark obsolete',
        tone: 'danger',
      }))
    )
      return;
    this.acting.set(true);
    this.bomService.obsolete(bom.id!).subscribe({
      next: (saved) => {
        this.bom.set(saved);
        this.toasts.success(`BOM ${bom.bomNumber} marked obsolete.`);
        this.acting.set(false);
      },
      error: () => this.acting.set(false),
    });
  }

  async remove(bom: BillOfMaterialDto): Promise<void> {
    if (!(await this.dialogs.delete('draft BOM', bom.bomNumber))) return;
    this.acting.set(true);
    this.bomService.delete(bom.id!).subscribe({
      next: () => {
        this.toasts.success(`BOM ${bom.bomNumber} deleted.`);
        this.back();
      },
      error: () => this.acting.set(false),
    });
  }

  releaseToProduction(bom: BillOfMaterialDto): void {
    if (bom.id) {
      // The app-wide toasts confirm the change, or show why it was refused.
      this.bomService.activate(bom.id).subscribe({ next: (saved) => this.bom.set(saved) });
      return;
    }
    this.bom.set({ ...bom, status: BomStatus.Active });
    this.toasts.success(`BOM ${bom.bomNumber} released to production.`);
  }
}
