import { readApiError } from '@autoreach/core/util/api-error';
import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  InventoryService,
  InventorySettingsDto,
  StockImportCheckDto,
  StockItemDto,
  StockKeptIn,
  ErpStockDto,
  StockLocationDto,
  StockLotDto,
  LocationKind,
  StockMovementDto,
  StockTracking,
  CostingMethod,
  StockCostLayerDto,
  StockBinDto,
  StockLevelDto,
} from '@autoreach/api/inventory/inventory.service';
import { ProductService } from '@autoreach/api/library/product.service';
import { ChartOfAccountService } from '@autoreach/api/finance/chart-of-account.service';
import { ChartOfAccountDto } from '@autoreach/api/finance/chart-of-account.models';
import { ArButton, ArChip, ArDialog } from '@autoreach/ui';
import { ArGrid } from '@autoreach/ui/grid';
import { GridModule } from '@syncfusion/ej2-angular-grids';
import { ArDateInput } from '@autoreach/ui/date-input';
import { ArSelect } from '@autoreach/ui/select';
import { ArStockBins } from './stock-bins';
import { parseRupees, rupees } from '@autoreach/core/util/rupees';
import { MOVE_LABEL, MoveKind, closeLocationBlock, parseLots, parseMove, qty } from './stock-logic';

interface MoveTarget {
  productId: string;
  partNumber: string;
  name: string;
  /** Batch or serial tracking, when known (a part picked from the catalogue search isn't). */
  numbering?: StockTracking;
}

const NUMBERING_LABEL: Record<StockTracking, string> = {
  None: 'Counted only',
  Batch: 'By batch',
  Serial: 'By serial number',
};

/**
 * Stock kept in AutoReach (with the re-order portal add-on): how many of each part at each location, every movement that changed it,
 * minimum levels, counts and imports. Customers on the portal see only “In stock / Limited / On order”; this page is the real figures.
 */
@Component({
  selector: 'ar-stock',
  imports: [
    ArTopbar,
    ArButton,
    ArChip,
    ArDialog,
    ArSelect,
    ArDateInput,
    ArGrid,
    GridModule,
    ArStockBins,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Stock"
      [subtitle]="subtitle()"
      help="Quantities of each catalogue part at each location. Every change is a movement (received, issued, adjusted, counted), so the history explains every figure. Parts on an open re-order request are held (reserved) until the quotation is won or lost; a won quotation issues its parts."
    >
      @if (tracking()) {
        <a ar-button variant="ghost" routerLink="/stock/transfers">Transfers</a>
        <a ar-button variant="ghost" routerLink="/stock/counts">Cycle counts</a>
        <a ar-button variant="ghost" routerLink="/stock/adjustments">Adjustments</a>
        <a ar-button variant="ghost" routerLink="/stock/parts">Part details</a>
        <a ar-button variant="ghost" routerLink="/stock/fulfilment">Picking</a>
        <a ar-button variant="ghost" routerLink="/stock/quality">Quality</a>
        <a ar-button variant="ghost" routerLink="/stock/expiring">Expiring</a>
        <button ar-button type="button" variant="ghost" icon="search" (click)="openTrace()">
          Trace a number
        </button>
      }
      @if (tracking() && canManage()) {
        <button ar-button type="button" variant="ghost" (click)="openImport()">Import</button>
        <button
          ar-button
          type="button"
          variant="primary"
          icon="plus"
          (click)="openMove(null, 'receive')"
        >
          Receive stock
        </button>
      }
      <!-- Without the add-on the server refuses every setting; the banner below says why. -->
      @if (canSettings() && settings()?.included !== false) {
        <button ar-button type="button" variant="ghost" icon="settings" (click)="openSettings()">
          Settings
        </button>
      }
    </ar-topbar>

    <div class="st ar-scroll">
      @if (error(); as e) {
        <p class="st__err" role="alert">{{ e }}</p>
      }
      @if (notice(); as n) {
        <p class="st__ok" role="status">{{ n }}</p>
      }

      @if (settings(); as s) {
        @if (!s.included) {
          <section class="setup">
            <h2>Stock comes with the re-order portal add-on</h2>
            <p class="st__hint">
              Ask your MNI Assist contact to switch on the re-order portal. Anything already
              recorded here stays readable.
            </p>
          </section>
        } @else if (s.keptIn === 'Erp') {
          <section class="setup">
            <h2>Stock is read from {{ erpName() }}</h2>
            <p class="st__hint">
              Customers on the re-order portal see availability from what the ERP last reported: on
              hand less what its open sales orders hold. Items match catalogue parts by part number;
              ones that don't match aren't shown to customers. Turn on “Stock on hand” on the ERP
              connection (Settings → Integrations) so every sync reads it.
            </p>
            <div class="bar">
              @if (canManage()) {
                <button
                  ar-button
                  type="button"
                  variant="primary"
                  [disabled]="busy()"
                  (click)="readErpStock()"
                >
                  {{ busy() ? 'Reading…' : 'Read stock now' }}
                </button>
              }
              @if (erpRows().length) {
                <span class="st__hint"
                  >Last read {{ when(erpRows()[0].syncedAtUtc) }} · {{ erpMatched() }} of
                  {{ erpRows().length }} rows match the catalogue</span
                >
              }
            </div>
          </section>
          @if (erpRows().length) {
            <ejs-grid arGrid="erp-stock" [dataSource]="erpRows()" aria-label="ERP Stock">
              <e-columns>
                <e-column field="itemCode" headerText="Item" width="220">
                  <ng-template #template let-r>
                    <b class="ar-mono">{{ r.itemCode }}</b>
                    <span class="sub">{{
                      r.productId ? r.productName : 'Not in the catalogue: not shown to customers'
                    }}</span>
                  </ng-template>
                </e-column>
                <e-column field="warehouse" headerText="Warehouse" width="160">
                  <ng-template #template let-r>
                    {{ r.warehouse || '—' }}
                  </ng-template>
                </e-column>
                <e-column field="onHand" headerText="On hand" textAlign="Right" width="110">
                  <ng-template #template let-r>
                    {{ n(r.onHand) }}
                  </ng-template>
                </e-column>
                <e-column field="committed" headerText="Committed" textAlign="Right" width="110">
                  <ng-template #template let-r>
                    {{ r.committed ? n(r.committed) : '—' }}
                  </ng-template>
                </e-column>
                <e-column field="available" headerText="Available" textAlign="Right" width="110">
                  <ng-template #template let-r>
                    <b>{{ n(r.available) }}</b>
                  </ng-template>
                </e-column>
              </e-columns>
            </ejs-grid>
          }
        } @else if (s.keptIn !== 'AutoReach') {
          <section class="setup">
            <h2>Where do you keep your stock?</h2>
            <p class="st__hint">
              Keeping it here lets the re-order portal show customers what's in stock, holds parts
              for their requests, and issues them when a quotation is won.
            </p>
            @if (canSettings()) {
              <button ar-button type="button" variant="primary" (click)="openSettings()">
                Set up stock
              </button>
            }
          </section>
        }
      }

      @if (tracking() || items().length) {
        <div class="bar">
          <input
            id="st-filter"
            class="ar-field__input bar__search"
            type="search"
            placeholder="Part number or name"
            aria-label="Find a part"
            [value]="filter()"
            (input)="filter.set($any($event.target).value)"
          />
          <label class="bar__check" for="st-low">
            <input
              id="st-low"
              type="checkbox"
              [checked]="lowOnly()"
              (change)="lowOnly.set($any($event.target).checked)"
            />
            Below minimum only
          </label>
        </div>

        @if (visible().length === 0) {
          <p class="st__hint">
            @if (items().length === 0) {
              No stock recorded yet. Import your opening stock, or receive a delivery.
            } @else {
              No parts match.
            }
          </p>
        } @else {
          <ejs-grid arGrid="stock-items" [dataSource]="visible()" aria-label="Stock items">
            <e-columns>
              <e-column field="partNumber" headerText="Part" width="240">
                <ng-template #template let-i>
                  <b class="ar-mono">{{ i.partNumber }}</b>
                  <span class="sub">{{ i.name }}</span>
                  @if (i.tracking && i.tracking !== 'None') {
                    <ar-chip tone="neutral">{{ numberingLabel(i.tracking) }}</ar-chip>
                  }
                </ng-template>
              </e-column>
              <e-column field="onHand" headerText="On hand" textAlign="Right" width="110">
                <ng-template #template let-i>
                  {{ n(i.onHand) }}
                </ng-template>
              </e-column>
              <e-column field="reserved" headerText="Held" textAlign="Right" width="100">
                <ng-template #template let-i>
                  {{ i.reserved ? n(i.reserved) : '—' }}
                </ng-template>
              </e-column>
              <e-column field="available" headerText="Available" textAlign="Right" width="120">
                <ng-template #template let-i>
                  <b>{{ n(i.available) }}</b>
                  @if (i.isLow) {
                    <ar-chip tone="warn">Low</ar-chip>
                  }
                </ng-template>
              </e-column>
              <e-column field="onOrder" headerText="On order" textAlign="Right" width="110">
                <ng-template #template let-i>
                  {{ i.onOrder ? n(i.onOrder) : '—' }}
                  @if (i.inTransit) {
                    <span class="sub">{{ n(i.inTransit) }} in transit</span>
                  }
                </ng-template>
              </e-column>
              <e-column field="valueInPaise" headerText="Value" textAlign="Right" width="130">
                <ng-template #template let-i>
                  @if (i.valueInPaise != null) {
                    {{ money(i.valueInPaise) }}
                    <span class="sub">{{
                      i.costingMethod === 'Fifo'
                        ? 'first in, first out'
                        : i.costingMethod === 'Standard'
                          ? 'standard cost'
                          : money(i.averageCostInPaise ?? 0) + ' avg'
                    }}</span>
                  } @else {
                    —
                  }
                </ng-template>
              </e-column>
              <e-column headerText="By location" width="200">
                <ng-template #template let-i>
                  @for (l of i.locations; track l.locationId) {
                    <span class="loc" [class.loc--low]="l.isLow"
                      >{{ l.locationName }}: {{ n(l.available)
                      }}{{ l.minLevel != null ? ' (min ' + n(l.minLevel) + ')' : ''
                      }}{{ l.maxLevel != null ? ' (max ' + n(l.maxLevel) + ')' : ''
                      }}{{ l.quarantine ? ' · ' + n(l.quarantine) + ' set aside' : ''
                      }}{{ l.binCode ? ' · usual bin ' + l.binCode : '' }}{{ binText(l)
                      }}{{ l.isOver ? ' · over' : '' }}</span
                    >
                  }
                </ng-template>
              </e-column>
              <e-column headerText="Actions" width="320">
                <ng-template #template let-i>
                  <div class="acts">
                    @if (tracking() && canManage()) {
                      <button type="button" class="act" (click)="openMove(i, 'receive')">
                        Receive
                      </button>
                      <button type="button" class="act" (click)="openMove(i, 'issue')">
                        Issue
                      </button>
                      @if (activeLocations().length > 1) {
                        <button type="button" class="act" (click)="openMove(i, 'transfer')">
                          Move
                        </button>
                      }
                      <button type="button" class="act" (click)="openMove(i, 'adjust')">
                        Adjust
                      </button>
                      <button type="button" class="act" (click)="openMove(i, 'count')">
                        Count
                      </button>
                      <button type="button" class="act" (click)="openMove(i, 'min')">
                        Minimum
                      </button>
                      <button type="button" class="act" (click)="openNumbering(i)">Tracking</button>
                    }
                    @if (tracking() && canManage()) {
                      <button type="button" class="act" (click)="openPut(i)">Put away</button>
                      <button type="button" class="act" (click)="openAside(i)">Set aside</button>
                      <button type="button" class="act" (click)="openLimits(i)">
                        Bin and limits
                      </button>
                    }
                    @if (tracking() && canSettings()) {
                      <button type="button" class="act" (click)="openCosting(i)">Costing</button>
                    }
                    @if (i.tracking && i.tracking !== 'None') {
                      <button type="button" class="act" (click)="openLots(i)">
                        {{ i.tracking === 'Serial' ? 'Serials' : 'Batches' }}
                      </button>
                    }
                    <button type="button" class="act" (click)="openHistory(i)">History</button>
                  </div>
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        }
      }
    </div>

    @if (move(); as m) {
      <ar-dialog [title]="moveTitle()" (dismiss)="move.set(null)">
        @if (m.target) {
          <p class="st__hint">
            <b class="ar-mono">{{ m.target.partNumber }}</b> · {{ m.target.name }}
          </p>
        } @else {
          <label class="ar-field" for="st-product">
            <span class="ar-field__label">Part</span>
            <input
              required
              id="st-product"
              class="ar-field__input"
              placeholder="Search the catalogue by part number or name"
              [value]="productQuery()"
              (input)="findProducts($any($event.target).value)"
            />
          </label>
          @if (products().length) {
            <ul class="pick">
              @for (p of products(); track p.productId) {
                <li>
                  <button type="button" class="act" (click)="pickProduct(p)">
                    <b class="ar-mono">{{ p.partNumber }}</b> {{ p.name }}
                  </button>
                </li>
              }
            </ul>
          }
        }
        <label class="ar-field" for="st-location">
          <span class="ar-field__label">{{ m.kind === 'transfer' ? 'From' : 'Location' }}</span>
          <select
            required
            id="st-location"
            class="ar-field__input"
            [value]="moveLocation()"
            (change)="pickMoveLocation($any($event.target).value)"
          >
            @for (l of activeLocations(); track l.id) {
              <option [value]="l.id">{{ l.name }}</option>
            }
          </select>
        </label>
        @if (m.kind === 'transfer') {
          <label class="ar-field" for="st-to">
            <span class="ar-field__label">To</span>
            <select
              required
              id="st-to"
              class="ar-field__input"
              (change)="moveTo.set($any($event.target).value)"
            >
              <option value="">Choose where it goes…</option>
              @for (l of activeLocations(); track l.id) {
                @if (l.id !== moveLocation()) {
                  <option [value]="l.id" [selected]="l.id === moveTo()">{{ l.name }}</option>
                }
              }
            </select>
          </label>
        }
        @if (m.kind !== 'min' && m.kind !== 'transfer' && moveBins().length) {
          <label class="ar-field" for="st-bin">
            <span class="ar-field__label"
              >Bin
              <span class="ar-field__opt">{{
                m.kind === 'receive'
                  ? "(optional: the part's usual bin if blank)"
                  : '(optional: taken from what has no bin, then the usual bin, if blank)'
              }}</span></span
            >
            <select
              id="st-bin"
              class="ar-field__input"
              [value]="moveBin()"
              (change)="moveBin.set($any($event.target).value)"
            >
              <option value="" [selected]="!moveBin()">No bin named</option>
              @for (b of moveBins(); track b.id) {
                <option [value]="b.id" [selected]="b.id === moveBin()">{{ b.code }}</option>
              }
            </select>
          </label>
        }
        <label class="ar-field" for="st-qty">
          <span class="ar-field__label">{{ quantityLabel() }}</span>
          <input
            required
            id="st-qty"
            class="ar-field__input"
            inputmode="decimal"
            [value]="moveQty()"
            (input)="moveQty.set($any($event.target).value)"
          />
        </label>
        @if (m.kind === 'receive') {
          <label class="ar-field" for="st-cost">
            <span class="ar-field__label"
              >Cost per unit, ₹ before GST
              <span class="ar-field__opt">(optional: moves the average cost)</span></span
            >
            <input
              id="st-cost"
              class="ar-field__input"
              inputmode="decimal"
              [value]="moveCost()"
              (input)="moveCost.set($any($event.target).value)"
            />
          </label>
        }
        @if (m.kind !== 'min' && m.target?.numbering === 'Serial') {
          @if (m.kind === 'receive' || m.kind === 'issue') {
            <label class="ar-field" for="st-proj">
              <span class="ar-field__label"
                >Project, machine or line <span class="ar-field__opt">optional</span></span
              >
              <input
                id="st-proj"
                class="ar-field__input"
                maxlength="64"
                [value]="moveProject()"
                (input)="moveProject.set($any($event.target).value)"
              />
            </label>
          }
          <label class="ar-field" for="st-lots">
            <span class="ar-field__label"
              >{{ m.kind === 'adjust' || m.kind === 'count' ? 'Serial number' : 'Serial numbers' }}
              <span class="ar-field__opt">{{
                m.kind === 'issue' || m.kind === 'transfer'
                  ? '(blank: the oldest go first)'
                  : m.kind === 'receive'
                    ? '(one per line, one per unit)'
                    : ''
              }}</span></span
            >
            @if (m.kind === 'adjust' || m.kind === 'count') {
              <input
                id="st-lots"
                class="ar-field__input ar-mono"
                [value]="moveLots()"
                (input)="moveLots.set($any($event.target).value)"
              />
            } @else {
              <textarea
                id="st-lots"
                class="ar-field__input ar-mono"
                rows="4"
                [value]="moveLots()"
                (input)="moveLots.set($any($event.target).value)"
              ></textarea>
            }
          </label>
        }
        @if (m.kind !== 'min' && m.target?.numbering === 'Batch') {
          <div class="st__pair">
            <label class="ar-field" for="st-lots">
              <span class="ar-field__label"
                >Batch number
                @if (m.kind === 'issue' || m.kind === 'transfer') {
                  <span class="ar-field__opt">(blank: soonest expiry first)</span>
                }
              </span>
              <input
                id="st-lots"
                class="ar-field__input ar-mono"
                [value]="moveLots()"
                (input)="moveLots.set($any($event.target).value)"
              />
            </label>
            @if (m.kind === 'receive') {
              <label class="ar-field" for="st-expiry">
                <span class="ar-field__label"
                  >Expiry <span class="ar-field__opt">(optional)</span></span
                >
                <input
                  id="st-expiry"
                  class="ar-field__input"
                  type="date"
                  [value]="moveExpiry()"
                  (input)="moveExpiry.set($any($event.target).value)"
                />
              </label>
            }
          </div>
        }
        @if (m.kind !== 'min') {
          <label class="ar-field" for="st-reason">
            <span class="ar-field__label"
              >Reason
              <span class="ar-field__opt">{{
                m.kind === 'adjust' ? '(required: damage, return, correction…)' : '(optional)'
              }}</span></span
            >
            <input
              id="st-reason"
              class="ar-field__input"
              [value]="moveReason()"
              (input)="moveReason.set($any($event.target).value)"
            />
          </label>
        }
        @if (dialogError(); as e) {
          <p class="st__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="move.set(null)">Cancel</button>
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="busy() || !m.target"
            (click)="saveMove()"
          >
            {{ busy() ? 'Saving…' : 'Save' }}
          </button>
        </div>
      </ar-dialog>
    }

    @if (numberingFor(); as nf) {
      <ar-dialog [title]="'Tracking · ' + nf.partNumber" (dismiss)="numberingFor.set(null)">
        <p class="st__hint">
          Track a part by batch (oils, filters with a shelf life) or by serial number (drives,
          controllers, anything under warranty). Every unit received then needs its number, issues
          take the soonest expiry or oldest first, and any number can be traced to the customer it
          went to. Change it only while none is in stock: count it to zero first.
        </p>
        @for (o of numberingOptions; track o) {
          <label class="st__radio" [for]="'st-num-' + o">
            <input
              type="radio"
              name="st-numbering"
              [id]="'st-num-' + o"
              [checked]="numberingChoice() === o"
              (change)="numberingChoice.set(o)"
            />
            {{ numberingLabel(o) }}
          </label>
        }
        @if (dialogError(); as e) {
          <p class="st__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="numberingFor.set(null)">
            Cancel
          </button>
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="busy()"
            (click)="saveNumbering()"
          >
            {{ busy() ? 'Saving…' : 'Save' }}
          </button>
        </div>
      </ar-dialog>
    }

    @if (putFor(); as pf) {
      <ar-dialog [title]="'Put away · ' + pf.partNumber" (dismiss)="putFor.set(null)">
        <p class="st__hint">
          Move stock between bins at a location, or put away stock that has no bin yet. On hand does
          not change.
        </p>
        <label class="ar-field" for="st-put-loc">
          <span class="ar-field__label">Location</span>
          <select
            id="st-put-loc"
            class="ar-field__input"
            [value]="putLocation()"
            (change)="pickPutLocation($any($event.target).value)"
          >
            @for (l of pf.locations; track l.locationId) {
              <option [value]="l.locationId" [selected]="l.locationId === putLocation()">
                {{ l.locationName }}
              </option>
            }
          </select>
        </label>
        <label class="ar-field" for="st-put-from">
          <span class="ar-field__label">From</span>
          <select
            id="st-put-from"
            class="ar-field__input"
            [value]="putFrom()"
            (change)="putFrom.set($any($event.target).value)"
          >
            <option value="" [selected]="!putFrom()">Stock with no bin yet</option>
            @for (b of putHeld(); track b.binId) {
              <option [value]="b.binId" [selected]="b.binId === putFrom()">
                {{ b.code }} ({{ n(b.onHand) }})
              </option>
            }
          </select>
        </label>
        <label class="ar-field" for="st-put-to">
          <span class="ar-field__label">To</span>
          <select
            id="st-put-to"
            class="ar-field__input"
            [value]="putTo()"
            (change)="putTo.set($any($event.target).value)"
          >
            <option value="" [selected]="!putTo()">Choose a bin…</option>
            @for (b of putBins(); track b.id) {
              <option [value]="b.id" [selected]="b.id === putTo()">{{ b.code }}</option>
            }
          </select>
        </label>
        <label class="ar-field" for="st-put-qty">
          <span class="ar-field__label">Quantity</span>
          <input
            id="st-put-qty"
            class="ar-field__input"
            inputmode="decimal"
            [value]="putQty()"
            (input)="putQty.set($any($event.target).value)"
          />
        </label>
        @if (dialogError(); as e) {
          <p class="st__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="putFor.set(null)">Cancel</button>
          <button ar-button type="button" variant="primary" [disabled]="busy()" (click)="savePut()">
            {{ busy() ? 'Saving…' : 'Move' }}
          </button>
        </div>
      </ar-dialog>
    }

    @if (asideFor(); as af) {
      <ar-dialog [title]="'Set aside · ' + af.partNumber" (dismiss)="asideFor.set(null)">
        <p class="st__hint">
          Stock set aside stays on hand but cannot be sold or promised: use it for goods awaiting
          inspection or found damaged. Release it when it is cleared, or adjust it down to write it
          off.
        </p>
        <label class="ar-field" for="st-aside-loc">
          <span class="ar-field__label">Location</span>
          <select
            id="st-aside-loc"
            class="ar-field__input"
            [value]="asideLocation()"
            (change)="asideLocation.set($any($event.target).value)"
          >
            @for (l of af.locations; track l.locationId) {
              <option [value]="l.locationId" [selected]="l.locationId === asideLocation()">
                {{ l.locationName }}: {{ n(l.available) }} available, {{ n(l.quarantine ?? 0) }} set
                aside
              </option>
            }
          </select>
        </label>
        <label class="st__radio" for="st-aside-set">
          <input
            type="radio"
            name="st-aside"
            id="st-aside-set"
            [checked]="!asideRelease()"
            (change)="asideRelease.set(false)"
          />
          Set aside
        </label>
        <label class="st__radio" for="st-aside-rel">
          <input
            type="radio"
            name="st-aside"
            id="st-aside-rel"
            [checked]="asideRelease()"
            (change)="asideRelease.set(true)"
          />
          Release back to sale
        </label>
        <label class="ar-field" for="st-aside-qty">
          <span class="ar-field__label">Quantity</span>
          <input
            id="st-aside-qty"
            class="ar-field__input"
            inputmode="decimal"
            [value]="asideQty()"
            (input)="asideQty.set($any($event.target).value)"
          />
        </label>
        <label class="ar-field" for="st-aside-why">
          <span class="ar-field__label">Reason (optional)</span>
          <input
            id="st-aside-why"
            class="ar-field__input"
            [value]="asideReason()"
            (input)="asideReason.set($any($event.target).value)"
          />
        </label>
        @if (dialogError(); as e) {
          <p class="st__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="asideFor.set(null)">
            Cancel
          </button>
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="busy()"
            (click)="saveAside()"
          >
            {{ busy() ? 'Saving…' : 'Save' }}
          </button>
        </div>
      </ar-dialog>
    }

    @if (limitsFor(); as lf) {
      <ar-dialog [title]="'Bin and limits · ' + lf.partNumber" (dismiss)="limitsFor.set(null)">
        <p class="st__hint">
          The bin is where this part is normally kept at the location. The maximum flags overstock;
          the safety stock replaces the figure stock planning works out.
        </p>
        <label class="ar-field" for="st-lim-loc">
          <span class="ar-field__label">Location</span>
          <select
            id="st-lim-loc"
            class="ar-field__input"
            [value]="limitsLocation()"
            (change)="pickLimitsLocation($any($event.target).value)"
          >
            @for (l of lf.locations; track l.locationId) {
              <option [value]="l.locationId" [selected]="l.locationId === limitsLocation()">
                {{ l.locationName }}
              </option>
            }
          </select>
        </label>
        <label class="ar-field" for="st-lim-bin">
          <span class="ar-field__label">Usual bin</span>
          <select
            id="st-lim-bin"
            class="ar-field__input"
            [value]="limitsBin()"
            (change)="limitsBin.set($any($event.target).value)"
          >
            <option value="" [selected]="!limitsBin()">No usual bin</option>
            @for (b of limitsBins(); track b.id) {
              <option [value]="b.id" [selected]="b.id === limitsBin()">{{ b.code }}</option>
            }
          </select>
        </label>
        <div class="st__pair">
          <label class="ar-field" for="st-lim-max">
            <span class="ar-field__label">Maximum level (blank: none)</span>
            <input
              id="st-lim-max"
              class="ar-field__input"
              inputmode="decimal"
              [value]="limitsMax()"
              (input)="limitsMax.set($any($event.target).value)"
            />
          </label>
          <label class="ar-field" for="st-lim-safe">
            <span class="ar-field__label">Safety stock (blank: planning decides)</span>
            <input
              id="st-lim-safe"
              class="ar-field__input"
              inputmode="decimal"
              [value]="limitsSafety()"
              (input)="limitsSafety.set($any($event.target).value)"
            />
          </label>
        </div>
        @if (dialogError(); as e) {
          <p class="st__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="limitsFor.set(null)">
            Cancel
          </button>
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="busy()"
            (click)="saveLimits()"
          >
            {{ busy() ? 'Saving…' : 'Save' }}
          </button>
        </div>
      </ar-dialog>
    }

    @if (costingFor(); as cf) {
      <ar-dialog [title]="'Costing · ' + cf.partNumber" (dismiss)="costingFor.set(null)">
        <p class="st__hint">
          Weighted average values everything that leaves at one blended cost. First in, first out
          values it at what the oldest receipt still on the shelf cost, so a price rise shows up in
          the cost of sales only once the cheaper stock is used.
        </p>
        <label class="st__radio" for="st-cost-follow">
          <input
            type="radio"
            name="st-costing"
            id="st-cost-follow"
            [checked]="costingChoice() === ''"
            (change)="costingChoice.set('')"
          />
          Follow the workspace ({{ costingLabel(costingDefault()) }})
        </label>
        @for (m of costingOptions; track m) {
          <label class="st__radio" [for]="'st-cost-' + m">
            <input
              type="radio"
              name="st-costing"
              [id]="'st-cost-' + m"
              [checked]="costingChoice() === m"
              (change)="costingChoice.set(m)"
            />
            {{ costingLabel(m) }}
          </label>
        }
        @if (costingChoice() === 'Standard') {
          <label class="ar-field" for="st-cost-std">
            <span class="ar-field__label">Standard cost per unit, ₹ before GST</span>
            <input
              id="st-cost-std"
              class="ar-field__input"
              inputmode="decimal"
              [value]="costingStandard()"
              (input)="costingStandard.set($any($event.target).value)"
            />
            <span class="st__hint"
              >Stock is valued and issued at this. What a receipt costs above or below it is
              recorded as a price variance on the receipt and shown in the stock report.</span
            >
          </label>
        }
        @if (costingLayers().length) {
          <table class="st__table" aria-label="Cost layers">
            <thead>
              <tr>
                <th>Received</th>
                <th>Where</th>
                <th class="num">Left</th>
                <th class="num">Cost each</th>
                <th class="num">Value</th>
              </tr>
            </thead>
            <tbody>
              @for (l of costingLayers(); track l.id) {
                <tr>
                  <td>{{ day(l.receivedAtUtc) }} · {{ l.source }}</td>
                  <td>{{ l.locationName }}</td>
                  <td class="num">{{ n(l.remainingQuantity) }} of {{ n(l.initialQuantity) }}</td>
                  <td class="num">{{ money(l.unitCostInPaise) }}</td>
                  <td class="num">{{ money(l.valueInPaise) }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
        @if (dialogError(); as e) {
          <p class="st__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="costingFor.set(null)">
            Cancel
          </button>
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="busy()"
            (click)="saveCosting()"
          >
            {{ busy() ? 'Saving…' : 'Save' }}
          </button>
        </div>
      </ar-dialog>
    }

    @if (lots(); as lv) {
      <ar-dialog
        [title]="(lv.item.tracking === 'Serial' ? 'Serials · ' : 'Batches · ') + lv.item.partNumber"
        (dismiss)="lots.set(null)"
      >
        @if (lv.rows.length === 0) {
          <p class="st__hint">None in stock.</p>
        } @else {
          <ejs-grid
            arGrid="stock-lots"
            [dataSource]="lv.rows"
            aria-label="Stock Batches or Serials"
          >
            <e-columns>
              <e-column
                [headerText]="lv.item.tracking === 'Serial' ? 'Serial' : 'Batch'"
                width="160"
              >
                <ng-template #template let-l>
                  <button type="button" class="act font-mono" (click)="trace(l.number)">
                    {{ l.number }}
                  </button>
                </ng-template>
              </e-column>
              <e-column field="locationName" headerText="Where" width="160"></e-column>
              <e-column headerText="Expiry" width="140" [visible]="lv.item.tracking === 'Batch'">
                <ng-template #template let-l>
                  {{ l.expiresOn ? day(l.expiresOn) : '—' }}
                  @if (l.expired) {
                    <ar-chip tone="warn">Expired</ar-chip>
                  } @else if (l.expiringSoon) {
                    <ar-chip tone="warn">Expires soon</ar-chip>
                  }
                </ng-template>
              </e-column>
              <e-column headerText="Made / warranty" width="200">
                <ng-template #template let-l>
                  {{ l.manufacturedOn ? day(l.manufacturedOn) : '—' }} /
                  {{ l.warrantyUntil ? day(l.warrantyUntil) : '—' }}
                  @if (l.warrantyExpired) {
                    <ar-chip tone="warn">Out of warranty</ar-chip>
                  }
                  @if (l.status === 'Issued') {
                    <ar-chip tone="neutral">Issued</ar-chip>
                  }
                  @if (canManage()) {
                    <button type="button" class="act" (click)="openLotDates(l)">Dates</button>
                  }
                </ng-template>
              </e-column>
              <e-column
                field="onHand"
                headerText="On hand"
                width="100"
                [textAlign]="'Right'"
                [visible]="lv.item.tracking === 'Batch'"
              >
                <ng-template #template let-l>
                  {{ n(l.onHand) }}
                </ng-template>
              </e-column>
              <e-column field="receivedAtUtc" headerText="Received" width="120">
                <ng-template #template let-l>
                  {{ day(l.receivedAtUtc) }}
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        }
      </ar-dialog>
    }

    @if (lotDates(); as ld) {
      <ar-dialog [title]="'Dates · ' + ld.number" (dismiss)="lotDates.set(null)">
        <label class="ar-field" for="st-ld-made">
          <span class="ar-field__label">Made on</span>
          <input
            id="st-ld-made"
            type="date"
            class="ar-field__input"
            [value]="ldMade()"
            (input)="ldMade.set($any($event.target).value)"
          />
        </label>
        <label class="ar-field" for="st-ld-war">
          <span class="ar-field__label">Warranty until</span>
          <input
            id="st-ld-war"
            type="date"
            class="ar-field__input"
            [value]="ldWarranty()"
            (input)="ldWarranty.set($any($event.target).value)"
          />
        </label>
        <label class="ar-field" for="st-ld-exp">
          <span class="ar-field__label">Expires on</span>
          <input
            id="st-ld-exp"
            type="date"
            class="ar-field__input"
            [value]="ldExpiry()"
            (input)="ldExpiry.set($any($event.target).value)"
          />
        </label>
        @if (dialogError(); as e) {
          <p class="st__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="lotDates.set(null)">
            Cancel
          </button>
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="busy()"
            (click)="saveLotDates(ld)"
          >
            Save dates
          </button>
        </div>
      </ar-dialog>
    }

    @if (traceOpen()) {
      <ar-dialog title="Trace a batch or serial number" (dismiss)="traceOpen.set(false)">
        <form class="st__pair" (submit)="$event.preventDefault(); trace(traceQuery())">
          <label class="ar-field" for="st-trace">
            <span class="ar-field__label"
              >Batch or serial number <span class="ar-field__opt">optional</span></span
            >
            <input
              id="st-trace"
              class="ar-field__input ar-mono"
              [value]="traceQuery()"
              (input)="traceQuery.set($any($event.target).value)"
            />
          </label>
          <div>
            <button
              ar-button
              type="submit"
              variant="primary"
              [disabled]="busy() || !traceQuery().trim()"
            >
              Trace
            </button>
          </div>
        </form>
        @if (traceRows(); as rows) {
          @if (rows.length === 0) {
            <p class="st__hint">Nothing recorded under that number.</p>
          } @else {
            <ejs-grid
              arGrid="stock-trace-rows"
              [dataSource]="rows"
              aria-label="Stock Trace Movements"
            >
              <e-columns>
                <e-column field="occurredAtUtc" headerText="When" width="130">
                  <ng-template #template let-r>
                    {{ when(r.occurredAtUtc) }}
                  </ng-template>
                </e-column>
                <e-column field="partNumber" headerText="Part" width="150">
                  <ng-template #template let-r>
                    <span class="ar-mono">{{ r.partNumber }}</span>
                  </ng-template>
                </e-column>
                <e-column headerText="What" width="180">
                  <ng-template #template let-r>
                    {{ kindLabel(r.kind) }}
                    @if (r.reason) {
                      <span class="sub block text-muted">{{ r.reason }}</span>
                    }
                  </ng-template>
                </e-column>
                <e-column field="locationName" headerText="Where" width="140"></e-column>
                <e-column field="quantity" headerText="Change" width="110" [textAlign]="'Right'">
                  <ng-template #template let-r>
                    <span [class.neg]="r.quantity < 0">
                      {{ r.quantity > 0 ? '+' : '' }}{{ n(r.quantity) }}
                    </span>
                  </ng-template>
                </e-column>
              </e-columns>
            </ejs-grid>
          }
        }
        @if (dialogError(); as e) {
          <p class="st__err" role="alert">{{ e }}</p>
        }
      </ar-dialog>
    }

    @if (history(); as h) {
      <ar-dialog [title]="'History · ' + h.item.partNumber" (dismiss)="history.set(null)">
        <label class="ar-field" for="st-hproj">
          <span class="ar-field__label">Only this project, machine or line</span>
          <input
            id="st-hproj"
            class="ar-field__input"
            [value]="historyProject()"
            (change)="filterHistory($any($event.target).value)"
          />
        </label>
        @if (h.rows.length === 0) {
          <p class="st__hint">No movements yet.</p>
        } @else {
          <ejs-grid
            arGrid="stock-history-rows"
            [dataSource]="h.rows"
            aria-label="Stock Movement History"
          >
            <e-columns>
              <e-column field="occurredAtUtc" headerText="When" width="130">
                <ng-template #template let-r>
                  {{ when(r.occurredAtUtc) }}
                </ng-template>
              </e-column>
              <e-column headerText="What" width="200">
                <ng-template #template let-r>
                  {{ kindLabel(r.kind) }}
                  @if (r.lotNumber) {
                    <span class="ar-mono"> · {{ r.lotNumber }}</span>
                  }
                  @if (r.projectRef) {
                    <span class="sub block text-muted">For {{ r.projectRef }}</span>
                  }
                  @if (r.reason) {
                    <span class="sub block text-muted">{{ r.reason }}</span>
                  }
                </ng-template>
              </e-column>
              <e-column field="locationName" headerText="Where" width="140"></e-column>
              <e-column field="quantity" headerText="Change" width="110" [textAlign]="'Right'">
                <ng-template #template let-r>
                  <span [class.neg]="r.quantity < 0">
                    {{ r.quantity > 0 ? '+' : '' }}{{ n(r.quantity) }}
                  </span>
                </ng-template>
              </e-column>
              <e-column
                field="onHandAfter"
                headerText="On hand after"
                width="130"
                [textAlign]="'Right'"
              >
                <ng-template #template let-r>
                  {{ n(r.onHandAfter) }}
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        }
      </ar-dialog>
    }

    @if (importOpen()) {
      <ar-dialog title="Import stock" (dismiss)="importOpen.set(false)">
        <p class="st__hint">
          A CSV with <code>part_number</code> and <code>quantity</code> columns, optionally
          <code>location</code> (a location's name; blank is the default) and
          <code>min_level</code>. Parts are matched to the catalogue by part number.
        </p>
        <fieldset class="radio">
          <legend>This file is</legend>
          <label for="st-imp-count"
            ><input
              id="st-imp-count"
              type="radio"
              name="st-imp"
              [checked]="setToCount()"
              (change)="setToCount.set(true); check.set(null)"
            />
            A count: set each part to the quantity (opening stock, a stocktake)</label
          >
          <label for="st-imp-add"
            ><input
              id="st-imp-add"
              type="radio"
              name="st-imp"
              [checked]="!setToCount()"
              (change)="setToCount.set(false); check.set(null)"
            />
            A delivery: add the quantity to what's there</label
          >
        </fieldset>
        <label class="ar-field" for="st-imp-file">
          <span class="ar-field__label">CSV file</span>
          <input
            id="st-imp-file"
            class="ar-field__input"
            type="file"
            accept=".csv,text/csv"
            (change)="readFile($any($event.target))"
          />
        </label>
        @if (check(); as c) {
          <p class="st__hint">
            <b>{{ c.usable }}</b> row{{ c.usable === 1 ? '' : 's' }} ready{{
              c.problems ? ', ' + c.problems + ' with a problem (skipped)' : ''
            }}.
          </p>
          <ejs-grid
            arGrid="stock-import-lines"
            [dataSource]="c.lines"
            aria-label="Stock Import Lines"
          >
            <e-columns>
              <e-column field="line" headerText="Line" width="70" [textAlign]="'Right'"></e-column>
              <e-column field="partNumber" headerText="Part" width="160">
                <ng-template #template let-l>
                  <div>
                    <span class="ar-mono">{{ l.partNumber }}</span>
                    @if (l.location) {
                      <span class="sub block text-muted">{{ l.location }}</span>
                    }
                  </div>
                </ng-template>
              </e-column>
              <e-column field="onHandNow" headerText="Now" width="100" [textAlign]="'Right'">
                <ng-template #template let-l>
                  {{ l.onHandNow != null ? n(l.onHandNow) : '—' }}
                </ng-template>
              </e-column>
              <e-column field="quantity" headerText="File" width="100" [textAlign]="'Right'">
                <ng-template #template let-l>
                  {{ n(l.quantity) }}
                </ng-template>
              </e-column>
              <e-column field="error" headerText="Problem" width="200">
                <ng-template #template let-l>
                  <span class="bad font-medium">{{ l.error || '' }}</span>
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        }
        @if (dialogError(); as e) {
          <p class="st__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="importOpen.set(false)">
            Close
          </button>
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="busy() || !check()?.usable"
            (click)="applyImport()"
          >
            {{ busy() ? 'Applying…' : 'Apply ' + (check()?.usable ?? 0) + ' rows' }}
          </button>
        </div>
      </ar-dialog>
    }

    @if (settingsOpen()) {
      <ar-dialog title="Stock settings" (dismiss)="settingsOpen.set(false)">
        <fieldset class="radio">
          <legend>Where does this workspace keep its stock?</legend>
          @for (o of keptOptions; track o.value) {
            <label [for]="'st-kept-' + o.value"
              ><input
                [id]="'st-kept-' + o.value"
                type="radio"
                name="st-kept"
                [checked]="kept() === o.value"
                (change)="kept.set(o.value)"
              />
              <span
                ><b>{{ o.label }}</b> <small>{{ o.hint }}</small></span
              ></label
            >
          }
        </fieldset>
        @if (kept() === 'AutoReach' && settings()?.erpSyncOn) {
          <p class="warn" role="alert">
            This workspace syncs with Tally or SAP. If stock is also kept there, you'll have two
            stock records that drift apart. Keep stock here only if the ERP doesn't track it, or
            choose “In Tally or SAP”.
          </p>
        }
        @if (kept() === 'AutoReach') {
          <label class="ar-field" for="st-default">
            <span class="ar-field__label"
              >Default location (portal requests and won quotations)</span
            >
            <select
              id="st-default"
              class="ar-field__input"
              [value]="defaultLocation()"
              (change)="defaultLocation.set($any($event.target).value)"
            >
              <!-- Empty is a real choice: the server keeps the current default, or
                   makes "Main store" when there is no location yet. -->
              <option value="" [selected]="!defaultLocation()">
                {{ locations().length ? 'Keep the current default' : 'Main store (created now)' }}
              </option>
              @for (l of activeLocations(); track l.id) {
                <option [value]="l.id" [selected]="l.id === defaultLocation()">{{ l.name }}</option>
              }
            </select>
          </label>
          <label class="bar__check" for="st-ledger">
            <input
              id="st-ledger"
              type="checkbox"
              [checked]="ledgerOn()"
              (change)="setLedger($any($event.target).checked)"
            />
            Post stock movements to the ledger: receipts, issues, adjustments, counts and
            standard-cost variance each post a voucher between the accounts below. Transfers,
            set-asides and bin moves post nothing.
          </label>
          @if (ledgerOn()) {
            @for (f of ledgerFields; track f.key) {
              <label class="ar-field" [for]="'st-led-' + f.key">
                <span class="ar-field__label">{{ f.label }} account ({{ f.hint }})</span>
                <select
                  [id]="'st-led-' + f.key"
                  class="ar-field__input"
                  [value]="ledgerPicks()[f.key]"
                  (change)="pickLedger(f.key, $any($event.target).value)"
                >
                  <option value="" [selected]="!ledgerPicks()[f.key]">Choose…</option>
                  @for (a of ledgerAccounts(); track a.id) {
                    <option [value]="a.id" [selected]="a.id === ledgerPicks()[f.key]">
                      {{ a.accountCode }} {{ a.accountName }}
                    </option>
                  }
                </select>
              </label>
            }
          }
          <label class="bar__check" for="st-appr">
            <input
              id="st-appr"
              type="checkbox"
              [checked]="approvalOn()"
              (change)="approvalOn.set($any($event.target).checked)"
            />
            Adjustments and counts worth more than the amount below wait for someone with the
            approve permission before stock changes. Blank means every one.
          </label>
          @if (approvalOn()) {
            <label class="ar-field" for="st-appr-limit">
              <span class="ar-field__label"
                >Approval needed above, ₹ (blank: every adjustment)</span
              >
              <input
                id="st-appr-limit"
                class="ar-field__input"
                inputmode="decimal"
                [value]="approvalLimit()"
                (input)="approvalLimit.set($any($event.target).value)"
              />
            </label>
          }
          <label class="bar__check" for="st-pappr">
            <input
              id="st-pappr"
              type="checkbox"
              [checked]="purchaseApprovalOn()"
              (change)="purchaseApprovalOn.set($any($event.target).checked)"
            />
            Purchase orders worth more than the amount below wait for someone with the
            purchase-approval permission before they are sent. Blank means every order.
          </label>
          @if (purchaseApprovalOn()) {
            <label class="ar-field" for="st-pappr-limit">
              <span class="ar-field__label"
                >Order approval needed above, ₹ (blank: every order)</span
              >
              <input
                id="st-pappr-limit"
                class="ar-field__input"
                inputmode="decimal"
                [value]="purchaseApprovalLimit()"
                (input)="purchaseApprovalLimit.set($any($event.target).value)"
              />
            </label>
          }
          <label class="bar__check" for="st-sepappr">
            <input
              id="st-sepappr"
              type="checkbox"
              [checked]="separateApprovals()"
              (change)="separateApprovals.set($any($event.target).checked)"
            />
            The person who raised a requisition, purchase order or adjustment cannot approve it
            themselves.
          </label>
          <label class="ar-field" for="st-countdays">
            <span class="ar-field__label"
              >Count class A parts every, days (blank: no schedule; B twice, C four times)</span
            >
            <input
              id="st-countdays"
              class="ar-field__input"
              inputmode="numeric"
              [value]="countDays()"
              (input)="countDays.set($any($event.target).value)"
            />
          </label>
          <label class="ar-field" for="st-expdays">
            <span class="ar-field__label">Warn about batches expiring within, days</span>
            <input
              id="st-expdays"
              class="ar-field__input"
              inputmode="numeric"
              [value]="expiryDays()"
              (input)="expiryDays.set($any($event.target).value)"
            />
          </label>
          <label class="bar__check" for="st-grn">
            <input
              id="st-grn"
              type="checkbox"
              [checked]="postGoodsReceipts()"
              (change)="postGoodsReceipts.set($any($event.target).checked)"
            />
            Goods receipt notes put what they receive into stock, set aside until inspected;
            accepted quantities are released and rejected ones written off. Leave off if you receive
            against purchase orders, which already posts stock.
          </label>
          <label class="bar__check" for="st-issue">
            <input
              id="st-issue"
              type="checkbox"
              [checked]="issueOnWin()"
              (change)="issueOnWin.set($any($event.target).checked)"
            />
            Issue the parts of a re-order portal order from stock when it is won. (Everything else
            leaves stock when its delivery challan is dispatched, or when a direct invoice is
            issued.)
          </label>
          <ar-stock-bins [locations]="activeLocations()" />
          <label class="ar-field" for="st-costing">
            <span class="ar-field__label">Cost stock that leaves by</span>
            <select
              id="st-costing"
              class="ar-field__input"
              [value]="costingDefault()"
              (change)="costingDefault.set($any($event.target).value)"
            >
              @for (m of costingOptions; track m) {
                <option [value]="m" [selected]="m === costingDefault()">
                  {{ costingLabel(m) }}
                </option>
              }
            </select>
            <span class="st__hint"
              >Changing it revalues nothing: stock already here is carried at its average cost until
              it is used. A single part can have its own method (Costing, on its row).</span
            >
          </label>
          <div class="locs">
            <span class="ar-field__label">Locations</span>
            @for (l of locations(); track l.id) {
              <div class="loc-row">
                @if (editingLocation() === l.id) {
                  <input
                    class="ar-field__input"
                    [attr.aria-label]="'New name for ' + l.name"
                    [value]="locationName()"
                    (input)="locationName.set($any($event.target).value)"
                    (keydown.enter)="renameLocation(l)"
                    (keydown.escape)="editingLocation.set(null)"
                  />
                  <button
                    ar-button
                    type="button"
                    variant="ghost"
                    [disabled]="!locationName().trim() || busy()"
                    (click)="renameLocation(l)"
                  >
                    Save
                  </button>
                  <button
                    ar-button
                    type="button"
                    variant="ghost"
                    (click)="editingLocation.set(null)"
                  >
                    Cancel
                  </button>
                } @else {
                  <span class="loc">{{ l.name }}{{ l.isActive ? '' : ' (closed)' }}</span>
                  <select
                    class="ar-field__input"
                    [attr.aria-label]="'Kind of ' + l.name"
                    [disabled]="busy()"
                    (change)="setLocationKind(l, $any($event.target).value)"
                  >
                    @for (k of locationKinds; track k) {
                      <option [value]="k" [selected]="k === (l.kind ?? 'Warehouse')">
                        {{ k }}
                      </option>
                    }
                  </select>
                  <button
                    ar-button
                    type="button"
                    variant="ghost"
                    [disabled]="busy()"
                    (click)="startRename(l)"
                  >
                    Rename
                  </button>
                  <button
                    ar-button
                    type="button"
                    variant="ghost"
                    [disabled]="busy() || !!closeLocationBlock(l, defaultLocation())"
                    [title]="closeLocationBlock(l, defaultLocation()) ?? ''"
                    (click)="setLocationOpen(l, !l.isActive)"
                  >
                    {{ l.isActive ? 'Close' : 'Reopen' }}
                  </button>
                }
              </div>
            }
            <div class="locs__add">
              <input
                id="st-newloc"
                class="ar-field__input"
                placeholder="New location, e.g. Service van 1"
                [value]="newLocation()"
                (input)="newLocation.set($any($event.target).value)"
              />
              <select
                class="ar-field__input"
                aria-label="Kind of the new location"
                (change)="newKind.set($any($event.target).value)"
              >
                @for (k of locationKinds; track k) {
                  <option [value]="k" [selected]="k === newKind()">{{ k }}</option>
                }
              </select>
              <button
                ar-button
                type="button"
                variant="ghost"
                [disabled]="!newLocation().trim() || busy()"
                (click)="addLocation()"
              >
                Add
              </button>
            </div>
          </div>
        }
        @if (dialogError(); as e) {
          <p class="st__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="settingsOpen.set(false)">
            Cancel
          </button>
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="busy()"
            (click)="saveSettings()"
          >
            Save
          </button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host {
      display: flex;
      flex-direction: column;
      min-height: 0;
      height: 100%;
    }
    .st {
      padding: var(--ar-space-4) var(--ar-space-5) var(--ar-space-8);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3);
    }
    .st__hint {
      margin: 0;
      font: 400 var(--ar-fs-sm)/1.5 var(--ar-font-sans);
      color: var(--ar-ink-500);
      max-width: 75ch;
    }
    .st__err {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-bad-600, #b42318);
    }
    .off {
      opacity: 0.6;
    }
    .st__pair {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: var(--ar-space-2h);
      align-items: end;
    }
    .st__radio {
      display: flex;
      gap: var(--ar-space-2);
      align-items: center;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .st__table {
      width: 100%;
      border-collapse: collapse;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .st__table th,
    .st__table td {
      padding: var(--ar-space-1h) var(--ar-space-2);
      text-align: left;
      border-bottom: 1px solid var(--ar-line-200);
    }
    .st__table .num {
      text-align: right;
    }
    .st__ok {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-good-600, #067647);
    }
    .setup {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-4);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
      align-items: flex-start;
    }
    .setup h2 {
      margin: 0;
      font: 600 var(--ar-fs-lg) var(--ar-font-sans);
    }
    .bar {
      display: flex;
      gap: var(--ar-space-3);
      align-items: center;
      flex-wrap: wrap;
    }
    .bar__search {
      flex: 1 1 240px;
      max-width: 360px;
    }
    .bar__check {
      display: flex;
      gap: var(--ar-space-2);
      align-items: center;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .tbl {
      overflow-x: auto;
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
    }
    .tbl--short {
      max-height: 280px;
      overflow: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    th,
    td {
      padding: var(--ar-space-2) var(--ar-space-2h);
      border-top: 1px solid var(--ar-line-100, #eef0f2);
      text-align: left;
      vertical-align: top;
    }
    thead th {
      border-top: 0;
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .neg {
      color: var(--ar-bad-600, #b42318);
    }
    tr.low td:first-child {
      box-shadow: inset 3px 0 0 var(--ar-amber-500, #f59e0b);
    }
    tr.bad td {
      color: var(--ar-bad-600, #b42318);
    }
    .sub {
      display: block;
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-xs);
    }
    .loc {
      display: inline-block;
      margin: 0 var(--ar-space-2) var(--ar-space-0h) 0;
      font-size: var(--ar-fs-xs);
      color: var(--ar-ink-600, #475467);
    }
    .loc--low {
      color: var(--ar-amber-700, #b54708);
      font-weight: 600;
    }
    .acts {
      white-space: nowrap;
    }
    .act {
      border: 0;
      background: none;
      padding: var(--ar-space-0h) var(--ar-space-1);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-teal-700, #0f766e);
      cursor: pointer;
    }
    .act:focus-visible {
      outline: 2px solid var(--ar-teal-600, #0d9488);
    }
    .sr {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }
    .pick {
      list-style: none;
      margin: 0;
      padding: 0;
      max-height: 180px;
      overflow: auto;
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-chip);
    }
    .radio {
      border: 0;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1h);
      font: 400 var(--ar-fs-sm)/1.45 var(--ar-font-sans);
    }
    .radio legend {
      font: 600 var(--ar-fs-sm) var(--ar-font-sans);
      margin-bottom: var(--ar-space-1);
    }
    .radio label {
      display: flex;
      gap: var(--ar-space-2);
      align-items: flex-start;
    }
    .radio small {
      display: block;
      color: var(--ar-ink-500);
    }
    .warn {
      margin: 0;
      padding: var(--ar-space-2) var(--ar-space-2h);
      border-radius: var(--ar-radius-control);
      background: var(--ar-amber-100, #fef3c7);
      color: var(--ar-amber-800, #92400e);
      font: 500 var(--ar-fs-sm)/1.45 var(--ar-font-sans);
    }
    .locs {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1);
    }
    .locs__add {
      display: flex;
      gap: var(--ar-space-2);
    }
    .loc-row {
      display: flex;
      align-items: center;
      gap: var(--ar-space-1h);
      flex-wrap: wrap;
    }
    .loc-row .loc {
      flex: 1;
      min-width: 0;
    }
    .loc-row .ar-field__input {
      flex: 1;
      min-width: 140px;
    }
    @include bp.phone {
      .st {
        padding-inline: var(--ar-space-3);
      }
    }
  `,
})
export class ArStock {
  private readonly api = inject(InventoryService);
  private readonly productsApi = inject(ProductService);
  private readonly chartApi = inject(ChartOfAccountService);
  private readonly permissions = inject(PermissionService);
  protected readonly canManage = grantedPolicy('AutoReach.Inventory.Manage', this.permissions);
  protected readonly canSettings = grantedPolicy('AutoReach.Inventory.Settings', this.permissions);

  protected readonly settings = signal<InventorySettingsDto | null>(null);
  protected readonly items = signal<StockItemDto[]>([]);
  protected readonly locations = signal<StockLocationDto[]>([]);
  protected readonly filter = signal('');
  protected readonly lowOnly = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly dialogError = signal<string | null>(null);

  protected readonly tracking = computed(() => this.settings()?.keptIn === 'AutoReach');
  protected readonly activeLocations = computed(() => this.locations().filter((l) => l.isActive));
  protected readonly visible = computed(() => {
    const f = this.filter().trim().toLowerCase();
    return this.items().filter(
      (i) =>
        (!this.lowOnly() || i.isLow) &&
        (!f || i.partNumber.toLowerCase().includes(f) || i.name.toLowerCase().includes(f)),
    );
  });
  protected readonly subtitle = computed(() => {
    const low = this.items().filter((i) => i.isLow).length;
    const value = this.items().reduce((sum, i) => sum + (i.valueInPaise ?? 0), 0);
    return (
      `${this.items().length} part${this.items().length === 1 ? '' : 's'} in stock records · ${low} below minimum` +
      (value ? ` · worth ${rupees(value)} at average cost` : '')
    );
  });

  // Move dialog.
  protected readonly move = signal<{ target: MoveTarget | null; kind: MoveKind } | null>(null);
  protected readonly moveLocation = signal('');
  /** Where a move sends the stock. */
  protected readonly moveTo = signal('');
  protected readonly moveQty = signal('');
  protected readonly moveReason = signal('');
  protected readonly moveLots = signal('');
  protected readonly moveProject = signal('');
  protected readonly lotDates = signal<StockLotDto | null>(null);
  protected readonly ldMade = signal('');
  protected readonly ldWarranty = signal('');
  protected readonly ldExpiry = signal('');
  protected readonly expiryDays = signal('30');
  protected readonly historyProject = signal('');
  protected readonly moveExpiry = signal('');
  protected readonly moveCost = signal('');
  protected readonly moveBin = signal('');
  protected readonly moveBins = signal<StockBinDto[]>([]);

  // Stock kept in Tally or SAP.
  protected readonly erpRows = signal<ErpStockDto[]>([]);
  protected readonly erpMatched = computed(() => this.erpRows().filter((r) => r.productId).length);
  protected readonly erpName = signal('Tally or SAP');

  // Batch and serial tracking.
  protected readonly putFor = signal<StockItemDto | null>(null);
  protected readonly putLocation = signal('');
  protected readonly putFrom = signal('');
  protected readonly putTo = signal('');
  protected readonly putQty = signal('');
  protected readonly putBins = signal<StockBinDto[]>([]);
  protected readonly putHeld = computed(
    () =>
      this.putFor()
        ?.locations.find((l) => l.locationId === this.putLocation())
        ?.bins?.filter((b) => b.onHand > 0) ?? [],
  );
  protected readonly asideFor = signal<StockItemDto | null>(null);
  protected readonly asideLocation = signal('');
  protected readonly asideRelease = signal(false);
  protected readonly asideQty = signal('');
  protected readonly asideReason = signal('');
  protected readonly limitsFor = signal<StockItemDto | null>(null);
  protected readonly limitsLocation = signal('');
  protected readonly limitsBin = signal('');
  protected readonly limitsMax = signal('');
  protected readonly limitsSafety = signal('');
  protected readonly limitsBins = signal<StockBinDto[]>([]);
  protected readonly costingOptions: CostingMethod[] = ['WeightedAverage', 'Fifo', 'Standard'];
  protected readonly costingStandard = signal('');
  protected readonly postGoodsReceipts = signal(false);
  protected readonly ledgerOn = signal(false);
  protected readonly ledgerAccounts = signal<ChartOfAccountDto[]>([]);
  protected readonly ledgerPicks = signal<Record<string, string>>({});
  protected readonly ledgerFields: { key: string; label: string; hint: string }[] = [
    { key: 'stock', label: 'Stock', hint: 'where stock is held (an asset)' },
    {
      key: 'goodsReceived',
      label: 'Goods received not billed',
      hint: 'the other side of a receipt until the bill is booked',
    },
    { key: 'costOfSales', label: 'Cost of sales', hint: 'goods issued, or taken back, for a sale' },
    {
      key: 'adjustments',
      label: 'Stock adjustments',
      hint: 'write-offs, finds and count differences',
    },
    {
      key: 'priceVariance',
      label: 'Price variance',
      hint: 'standard cost: paid above or below the standard',
    },
  ];
  protected readonly purchaseApprovalOn = signal(false);
  protected readonly purchaseApprovalLimit = signal('');
  protected readonly approvalOn = signal(false);
  protected readonly approvalLimit = signal('');
  protected readonly costingDefault = signal<CostingMethod>('WeightedAverage');
  protected readonly costingFor = signal<StockItemDto | null>(null);
  protected readonly costingChoice = signal<CostingMethod | ''>('');
  protected readonly costingLayers = signal<StockCostLayerDto[]>([]);
  protected readonly numberingOptions: StockTracking[] = ['None', 'Batch', 'Serial'];
  protected readonly numberingFor = signal<StockItemDto | null>(null);
  protected readonly numberingChoice = signal<StockTracking>('None');
  protected readonly lots = signal<{ item: StockItemDto; rows: StockLotDto[] } | null>(null);
  protected readonly traceOpen = signal(false);
  protected readonly traceQuery = signal('');
  protected readonly traceRows = signal<StockMovementDto[] | null>(null);
  protected readonly productQuery = signal('');
  protected readonly products = signal<MoveTarget[]>([]);
  protected readonly moveTitle = computed(() => MOVE_LABEL[this.move()?.kind ?? 'receive'].title);
  protected readonly quantityLabel = computed(
    () => MOVE_LABEL[this.move()?.kind ?? 'receive'].quantity,
  );

  // History, import, settings.
  protected readonly history = signal<{ item: StockItemDto; rows: StockMovementDto[] } | null>(
    null,
  );
  protected readonly importOpen = signal(false);
  protected readonly setToCount = signal(true);
  protected readonly csv = signal('');
  protected readonly check = signal<StockImportCheckDto | null>(null);
  protected readonly settingsOpen = signal(false);
  protected readonly kept = signal<StockKeptIn>('NotTracked');
  protected readonly defaultLocation = signal('');
  protected readonly issueOnWin = signal(true);
  protected readonly newLocation = signal('');
  protected readonly newKind = signal<LocationKind>('Warehouse');
  protected readonly locationKinds: LocationKind[] = [
    'Warehouse',
    'Store',
    'Transit',
    'Scrap',
    'Returns',
  ];
  protected readonly countDays = signal('');
  protected readonly separateApprovals = signal(false);
  /** The location being renamed in the settings dialog, if any. */
  protected readonly editingLocation = signal<string | null>(null);
  protected readonly locationName = signal('');
  protected readonly keptOptions: { value: StockKeptIn; label: string; hint: string }[] = [
    {
      value: 'AutoReach',
      label: 'Here, in MNI Assist',
      hint: 'Levels, movements and counts here; the portal shows availability.',
    },
    {
      value: 'Erp',
      label: 'In Tally or SAP',
      hint: 'Read from the ERP on each sync; the portal shows availability from it.',
    },
    {
      value: 'NotTracked',
      label: "We don't track stock",
      hint: 'No stock anywhere in MNI Assist.',
    },
  ];

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    this.error.set(null);

    try {
      const [settings, locations, items] = await Promise.all([
        firstValueFrom(this.api.getSettings()),
        firstValueFrom(this.api.getLocations()),
        firstValueFrom(this.api.getLevels()),
      ]);
      this.settings.set(settings);
      this.costingDefault.set(settings.defaultCostingMethod ?? 'WeightedAverage');
      this.locations.set(locations);
      this.items.set(items);
      if (settings.keptIn === 'Erp') {
        this.erpRows.set(await firstValueFrom(this.api.getErpStock()));
      }
    } catch (e: unknown) {
      this.error.set(problem(e, 'Could not load stock.'));
    }
  }

  protected n(value: number): string {
    return qty(value);
  }

  protected kindLabel(kind: string): string {
    return (
      {
        Opening: 'Opening stock',
        Receipt: 'Received',
        Issue: 'Issued',
        Adjustment: 'Adjusted',
        Count: 'Counted',
        TransferOut: 'Moved out',
        TransferIn: 'Moved in',
        QuarantineIn: 'Set aside',
        QuarantineOut: 'Released from set aside',
        BinMove: 'Moved between bins',
      }[kind] ?? kind
    );
  }

  protected when(iso: string): string {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  // ---- Moves ---------------------------------------------------------------------------------------------------------------

  protected async readErpStock(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const result = await firstValueFrom(this.api.readErpStock());
      if (!result.anyConnection) {
        this.error.set(
          'No connected ERP has “Stock on hand” switched on. Turn it on under Settings → Integrations.',
        );
      } else if (result.error) {
        this.error.set(`The ERP couldn't be read: ${result.error}`);
      } else {
        this.notice.set(`Read ${result.rows} rows; ${result.matched} match catalogue parts.`);
      }
      this.erpRows.set(await firstValueFrom(this.api.getErpStock()));
    } catch (e: unknown) {
      this.error.set(problem(e, 'Stock could not be read from the ERP.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected money(paise: number): string {
    return rupees(Math.round(paise));
  }

  protected openPut(item: StockItemDto): void {
    this.dialogError.set(null);
    this.putFor.set(item);
    this.putQty.set('');
    this.putFrom.set('');
    this.putTo.set('');
    this.pickPutLocation(item.locations[0]?.locationId ?? '');
  }

  protected pickPutLocation(locationId: string): void {
    this.putLocation.set(locationId);
    this.putFrom.set('');
    this.putTo.set('');
    this.putBins.set([]);
    if (locationId) {
      void firstValueFrom(this.api.getBins(locationId))
        .then((bins) => this.putBins.set(bins.filter((b) => b.isActive)))
        .catch(() => this.putBins.set([]));
    }
  }

  protected async savePut(): Promise<void> {
    const item = this.putFor();
    if (!item) return;
    const quantity = Number(this.putQty().trim().replace(/,/g, ''));
    if (!this.putTo()) {
      this.dialogError.set('Choose the bin to move it to.');
      return;
    }
    if (!(quantity > 0)) {
      this.dialogError.set('Enter a quantity above zero.');
      return;
    }
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      await firstValueFrom(
        this.api.moveBin({
          productId: item.productId,
          locationId: this.putLocation(),
          fromBinId: this.putFrom() || null,
          toBinId: this.putTo(),
          quantity,
        }),
      );
      this.items.set(await firstValueFrom(this.api.getLevels()));
      this.notice.set(`${item.partNumber}: ${this.n(quantity)} moved.`);
      this.putFor.set(null);
    } catch (e: unknown) {
      this.dialogError.set(problem(e, 'That could not be moved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected openAside(item: StockItemDto): void {
    this.dialogError.set(null);
    this.asideLocation.set(item.locations[0]?.locationId ?? '');
    this.asideRelease.set(false);
    this.asideQty.set('');
    this.asideReason.set('');
    this.asideFor.set(item);
  }

  protected async saveAside(): Promise<void> {
    const item = this.asideFor();
    if (!item) return;
    const quantity = Number(this.asideQty().trim().replace(/,/g, ''));
    if (!(quantity > 0)) {
      this.dialogError.set('Enter a quantity above zero.');
      return;
    }
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      await firstValueFrom(
        this.api.quarantine({
          productId: item.productId,
          locationId: this.asideLocation(),
          quantity,
          release: this.asideRelease(),
          reason: this.asideReason().trim() || null,
        }),
      );
      this.items.set(await firstValueFrom(this.api.getLevels()));
      this.notice.set(
        `${item.partNumber}: ${this.n(quantity)} ${this.asideRelease() ? 'released back to sale' : 'set aside'}.`,
      );
      this.asideFor.set(null);
    } catch (e: unknown) {
      this.dialogError.set(problem(e, 'That could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async openLimits(item: StockItemDto): Promise<void> {
    this.dialogError.set(null);
    this.limitsFor.set(item);
    this.pickLimitsLocation(item.locations[0]?.locationId ?? '');
  }

  protected pickLimitsLocation(locationId: string): void {
    const item = this.limitsFor();
    const level = item?.locations.find((l) => l.locationId === locationId);
    this.limitsLocation.set(locationId);
    this.limitsBin.set(level?.binId ?? '');
    this.limitsMax.set(level?.maxLevel != null ? String(level.maxLevel) : '');
    this.limitsSafety.set(level?.safetyStock != null ? String(level.safetyStock) : '');
    this.limitsBins.set([]);
    if (locationId) {
      void firstValueFrom(this.api.getBins(locationId))
        .then((bins) => this.limitsBins.set(bins.filter((b) => b.isActive)))
        .catch(() => this.limitsBins.set([]));
    }
  }

  protected async saveLimits(): Promise<void> {
    const item = this.limitsFor();
    if (!item || !this.limitsLocation()) return;
    const max = this.limitsMax().trim() === '' ? null : Number(this.limitsMax().replace(/,/g, ''));
    const safety =
      this.limitsSafety().trim() === '' ? null : Number(this.limitsSafety().replace(/,/g, ''));
    if ((max !== null && !(max >= 0)) || (safety !== null && !(safety >= 0))) {
      this.dialogError.set('Limits are numbers of zero or more, or leave them blank.');
      return;
    }
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      await firstValueFrom(
        this.api.setLimits({
          productId: item.productId,
          locationId: this.limitsLocation(),
          maxLevel: max,
          safetyStock: safety,
        }),
      );
      await firstValueFrom(
        this.api.setBin({
          productId: item.productId,
          locationId: this.limitsLocation(),
          binId: this.limitsBin() || null,
        }),
      );
      this.items.set(await firstValueFrom(this.api.getLevels()));
      this.notice.set(`${item.partNumber}: bin and limits saved.`);
      this.limitsFor.set(null);
    } catch (e: unknown) {
      this.dialogError.set(problem(e, 'The bin and limits could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected costingLabel(m: CostingMethod): string {
    return m === 'Fifo'
      ? 'First in, first out (FIFO)'
      : m === 'Standard'
        ? 'Standard cost'
        : 'Weighted average';
  }

  protected async openCosting(item: StockItemDto): Promise<void> {
    this.dialogError.set(null);
    this.costingChoice.set(item.costingMethodIsOwn ? (item.costingMethod ?? '') : '');
    this.costingStandard.set(
      item.standardCostInPaise != null ? (item.standardCostInPaise / 100).toFixed(2) : '',
    );
    this.costingLayers.set([]);
    this.costingFor.set(item);
    try {
      this.costingLayers.set(await firstValueFrom(this.api.getCostLayers(item.productId)));
    } catch {
      this.costingLayers.set([]);
    }
  }

  protected async saveCosting(): Promise<void> {
    const item = this.costingFor();
    if (!item) return;
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      const method = this.costingChoice();
      const standard = method === 'Standard' ? parseRupees(this.costingStandard()) : null;
      if (method === 'Standard' && !standard) {
        this.dialogError.set('Enter the standard cost per unit in rupees.');
        return;
      }
      await firstValueFrom(
        this.api.setCostingMethod({
          productId: item.productId,
          method: method || null,
          standardCostInPaise: standard,
        }),
      );
      this.items.set(await firstValueFrom(this.api.getLevels()));
      this.notice.set(
        `${item.partNumber}: ${method ? this.costingLabel(method) : 'follows the workspace'}.`,
      );
      this.costingFor.set(null);
    } catch (e: unknown) {
      this.dialogError.set(problem(e, 'The costing method could not be changed.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected numberingLabel(t: StockTracking): string {
    return NUMBERING_LABEL[t] ?? t;
  }

  protected day(iso: string): string {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  protected openNumbering(item: StockItemDto): void {
    this.dialogError.set(null);
    this.numberingChoice.set(item.tracking ?? 'None');
    this.numberingFor.set(item);
  }

  protected async saveNumbering(): Promise<void> {
    const item = this.numberingFor();
    if (!item) return;
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      await firstValueFrom(
        this.api.setTracking({ productId: item.productId, tracking: this.numberingChoice() }),
      );
      this.items.set(await firstValueFrom(this.api.getLevels()));
      this.notice.set(`${item.partNumber}: ${this.numberingLabel(this.numberingChoice())}.`);
      this.numberingFor.set(null);
    } catch (e: unknown) {
      this.dialogError.set(problem(e, 'The tracking could not be changed.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async openLots(item: StockItemDto): Promise<void> {
    try {
      this.lots.set({ item, rows: await firstValueFrom(this.api.getLots(item.productId)) });
    } catch (e: unknown) {
      this.error.set(problem(e, 'Could not load the batches or serials.'));
    }
  }

  protected openLotDates(l: StockLotDto): void {
    this.dialogError.set(null);
    this.ldMade.set(l.manufacturedOn?.slice(0, 10) ?? '');
    this.ldWarranty.set(l.warrantyUntil?.slice(0, 10) ?? '');
    this.ldExpiry.set(l.expiresOn?.slice(0, 10) ?? '');
    this.lotDates.set(l);
  }

  protected async saveLotDates(l: StockLotDto): Promise<void> {
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      await firstValueFrom(
        this.api.setLotDates({
          lotId: l.id,
          manufacturedOn: this.ldMade() || null,
          warrantyUntil: this.ldWarranty() || null,
          expiresOn: this.ldExpiry() || null,
        }),
      );
      this.lotDates.set(null);
      const lv = this.lots();
      if (lv)
        this.lots.set({
          item: lv.item,
          rows: await firstValueFrom(this.api.getLots(lv.item.productId)),
        });
    } catch (e: unknown) {
      this.dialogError.set(problem(e, 'The dates could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async filterHistory(text: string): Promise<void> {
    this.historyProject.set(text);
    const h = this.history();
    if (!h) return;
    try {
      this.history.set({
        item: h.item,
        rows: await firstValueFrom(
          this.api.getMovements(h.item.productId, null, text.trim() || null),
        ),
      });
    } catch (e: unknown) {
      this.error.set(problem(e, 'Could not load the history.'));
    }
  }

  protected openTrace(): void {
    this.dialogError.set(null);
    this.traceRows.set(null);
    this.traceOpen.set(true);
  }

  protected async trace(number: string): Promise<void> {
    const n = number.trim();
    if (!n) return;
    this.lots.set(null);
    this.traceQuery.set(n);
    this.traceOpen.set(true);
    this.dialogError.set(null);
    this.busy.set(true);
    try {
      this.traceRows.set(await firstValueFrom(this.api.getTrace(n)));
    } catch (e: unknown) {
      this.dialogError.set(problem(e, 'That number could not be traced.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected pickMoveLocation(locationId: string): void {
    this.moveLocation.set(locationId);
    this.moveBin.set('');
    this.loadMoveBins(locationId);
  }

  private loadMoveBins(locationId: string): void {
    this.moveBins.set([]);
    if (!locationId) return;
    void firstValueFrom(this.api.getBins(locationId))
      .then((bins) => this.moveBins.set(bins.filter((b) => b.isActive)))
      .catch(() => this.moveBins.set([]));
  }

  protected binText(l: StockLevelDto): string {
    const bins = l.bins ?? [];
    if (!bins.length) return '';
    const parts = bins.map((b) => `${b.code}: ${this.n(b.onHand)}`);
    if ((l.unbinned ?? 0) > 0) parts.push(`no bin: ${this.n(l.unbinned ?? 0)}`);
    return ' · ' + parts.join(', ');
  }

  protected openMove(item: StockItemDto | null, kind: MoveKind): void {
    this.dialogError.set(null);
    this.moveQty.set('');
    this.moveReason.set('');
    this.moveLots.set('');
    this.moveProject.set('');
    this.moveExpiry.set('');
    this.moveCost.set('');
    this.moveTo.set('');
    this.productQuery.set('');
    this.products.set([]);
    const at =
      item?.locations[0]?.locationId ??
      this.settings()?.defaultLocationId ??
      this.activeLocations()[0]?.id ??
      '';
    this.moveLocation.set(at);
    this.moveBin.set('');
    this.loadMoveBins(at);
    if (item && kind === 'min') {
      const min = item.locations.find((l) => l.locationId === at)?.minLevel;
      this.moveQty.set(min != null ? String(min) : '');
    }
    this.move.set({
      target: item
        ? {
            productId: item.productId,
            partNumber: item.partNumber,
            name: item.name,
            numbering: item.tracking ?? 'None',
          }
        : null,
      kind,
    });
  }

  private productTimer: ReturnType<typeof setTimeout> | null = null;

  protected findProducts(text: string): void {
    this.productQuery.set(text);
    if (this.productTimer) clearTimeout(this.productTimer);
    if (text.trim().length < 2) {
      this.products.set([]);
      return;
    }
    this.productTimer = setTimeout(async () => {
      try {
        const page = await firstValueFrom(
          this.productsApi.getList({ filter: text.trim(), activeOnly: true, maxResultCount: 10 }),
        );
        this.products.set(
          (page.items ?? []).map((p) => ({
            productId: p.id!,
            partNumber: p.partNumber ?? '',
            name: p.name ?? '',
          })),
        );
      } catch {
        this.products.set([]);
      }
    }, 250);
  }

  protected pickProduct(p: MoveTarget): void {
    this.move.update((m) => (m ? { ...m, target: p } : m));
    this.products.set([]);
  }

  protected async saveMove(): Promise<void> {
    const m = this.move();
    if (!m?.target) return;
    const parsed = parseMove(m.kind, this.moveQty(), this.moveReason());
    if ('error' in parsed) {
      this.dialogError.set(parsed.error);
      return;
    }
    if (!this.moveLocation()) {
      this.dialogError.set('Choose a location.');
      return;
    }
    if (m.kind === 'transfer' && (!this.moveTo() || this.moveTo() === this.moveLocation())) {
      this.dialogError.set('Choose a different location to move it to.');
      return;
    }
    const cost = m.kind === 'receive' ? parseRupees(this.moveCost()) : null;
    if (cost === undefined) {
      this.dialogError.set('Enter the cost per unit in rupees, or leave it blank.');
      return;
    }
    const lots = parseLots(
      m.kind,
      m.target.numbering ?? 'None',
      parsed.quantity,
      this.moveLots(),
      this.moveExpiry(),
    );
    if ('error' in lots) {
      this.dialogError.set(lots.error);
      return;
    }
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      const input = {
        productId: m.target.productId,
        locationId: this.moveLocation(),
        quantity: parsed.quantity ?? 0,
        reason: this.moveReason().trim() || null,
        lots: lots.lots,
        unitCostInPaise: m.kind === 'receive' ? cost : null,
        binId: m.kind === 'transfer' || m.kind === 'min' ? null : this.moveBin() || null,
        projectRef:
          m.kind === 'receive' || m.kind === 'issue' ? this.moveProject().trim() || null : null,
      };
      let waiting: string | null = null;
      switch (m.kind) {
        case 'receive':
          await firstValueFrom(this.api.receive(input));
          break;
        case 'issue':
          await firstValueFrom(this.api.issue(input));
          break;
        case 'transfer':
          await firstValueFrom(
            this.api.transfer({
              productId: input.productId,
              fromLocationId: input.locationId,
              toLocationId: this.moveTo(),
              quantity: input.quantity,
              reason: input.reason,
              lots: input.lots,
            }),
          );
          break;
        case 'adjust':
          waiting = (await firstValueFrom(this.api.adjust(input)))?.pendingNumber ?? null;
          break;
        case 'count':
          waiting = (await firstValueFrom(this.api.count(input)))?.pendingNumber ?? null;
          break;
        case 'min':
          await firstValueFrom(
            this.api.setMinLevel({
              productId: input.productId,
              locationId: input.locationId,
              minLevel: parsed.quantity,
            }),
          );
          break;
      }
      this.items.set(await firstValueFrom(this.api.getLevels()));
      this.notice.set(
        waiting
          ? `${m.target.partNumber}: sent for approval as ${waiting}. Stock changes when it is approved.`
          : MOVE_LABEL[m.kind].done.replace('{0}', m.target.partNumber),
      );
      this.move.set(null);
    } catch (e: unknown) {
      this.dialogError.set(problem(e, 'That could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async openHistory(item: StockItemDto): Promise<void> {
    try {
      this.historyProject.set('');
      this.history.set({ item, rows: await firstValueFrom(this.api.getMovements(item.productId)) });
    } catch (e: unknown) {
      this.error.set(problem(e, 'Could not load the history.'));
    }
  }

  // ---- Import --------------------------------------------------------------------------------------------------------------

  protected openImport(): void {
    this.csv.set('');
    this.check.set(null);
    this.dialogError.set(null);
    this.importOpen.set(true);
  }

  protected async readFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      this.dialogError.set('That file is over 2 MB. Split it into smaller files.');
      return;
    }
    this.csv.set(await file.text());
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      this.check.set(
        await firstValueFrom(
          this.api.checkImport({ csv: this.csv(), setToCount: this.setToCount() }),
        ),
      );
    } catch (e: unknown) {
      this.check.set(null);
      this.dialogError.set(problem(e, 'The file could not be read.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async applyImport(): Promise<void> {
    this.busy.set(true);
    try {
      const n = await firstValueFrom(
        this.api.applyImport({ csv: this.csv(), setToCount: this.setToCount() }),
      );
      this.notice.set(n === 1 ? '1 row applied.' : `${n} rows applied.`);
      this.importOpen.set(false);
      await this.load();
    } catch (e: unknown) {
      this.dialogError.set(problem(e, 'The import could not be applied.'));
    } finally {
      this.busy.set(false);
    }
  }

  // ---- Settings ------------------------------------------------------------------------------------------------------------

  protected openSettings(): void {
    const s = this.settings();
    this.kept.set(s?.keptIn ?? 'NotTracked');
    this.defaultLocation.set(s?.defaultLocationId ?? '');
    this.issueOnWin.set(s?.issueOnWin ?? true);
    this.costingDefault.set(s?.defaultCostingMethod ?? 'WeightedAverage');
    this.postGoodsReceipts.set(s?.postGoodsReceipts ?? false);
    this.ledgerOn.set(s?.postLedger ?? false);
    if (this.ledgerOn()) this.setLedger(true);
    this.ledgerPicks.set({
      stock: s?.stockAccountId ?? '',
      goodsReceived: s?.goodsReceivedAccountId ?? '',
      costOfSales: s?.costOfSalesAccountId ?? '',
      adjustments: s?.stockAdjustmentAccountId ?? '',
      priceVariance: s?.priceVarianceAccountId ?? '',
    });
    this.expiryDays.set(String(s?.expiryAlertDays ?? 30));
    this.countDays.set(s?.countEveryDays ? String(s.countEveryDays) : '');
    this.separateApprovals.set(!!s?.separateApprovals);
    this.purchaseApprovalOn.set(s?.purchaseApprovalLimitInPaise != null);
    this.purchaseApprovalLimit.set(
      s?.purchaseApprovalLimitInPaise ? String(s.purchaseApprovalLimitInPaise / 100) : '',
    );
    this.approvalOn.set(s?.adjustmentApprovalLimitInPaise != null);
    this.approvalLimit.set(
      s?.adjustmentApprovalLimitInPaise ? String(s.adjustmentApprovalLimitInPaise / 100) : '',
    );
    this.newLocation.set('');
    this.dialogError.set(null);
    this.settingsOpen.set(true);
  }

  protected async addLocation(): Promise<void> {
    this.busy.set(true);
    try {
      const made = await firstValueFrom(
        this.api.createLocation({
          name: this.newLocation().trim(),
          isActive: true,
          kind: this.newKind(),
        }),
      );
      this.locations.update((list) => [...list, made]);
      this.newLocation.set('');
      // The first place stock can go is the obvious default.
      if (!this.defaultLocation() && made.id) this.defaultLocation.set(made.id);
    } catch (e: unknown) {
      this.dialogError.set(problem(e, 'The location could not be added.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected readonly closeLocationBlock = closeLocationBlock;

  protected startRename(l: StockLocationDto): void {
    this.locationName.set(l.name);
    this.editingLocation.set(l.id);
  }

  protected async renameLocation(l: StockLocationDto): Promise<void> {
    const name = this.locationName().trim();
    if (!name) return;
    if (name === l.name) {
      this.editingLocation.set(null);
      return;
    }
    if (await this.saveLocation(l, { name, isActive: l.isActive }, 'renamed')) {
      this.editingLocation.set(null);
    }
  }

  protected async setLocationKind(l: StockLocationDto, kind: LocationKind): Promise<void> {
    await this.saveLocation(l, { name: l.name, isActive: l.isActive, kind }, 'changed');
  }

  /** Closing keeps the location's history; the API refuses to close the default location. */
  protected async setLocationOpen(l: StockLocationDto, open: boolean): Promise<void> {
    await this.saveLocation(l, { name: l.name, isActive: open }, open ? 'reopened' : 'closed');
  }

  private async saveLocation(
    l: StockLocationDto,
    input: { name: string; isActive: boolean; kind?: LocationKind | null },
    verb: string,
  ): Promise<boolean> {
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      const saved = await firstValueFrom(this.api.updateLocation(l.id, input));
      this.locations.update((list) => list.map((x) => (x.id === saved.id ? saved : x)));
      return true;
    } catch (e: unknown) {
      this.dialogError.set(problem(e, `The location could not be ${verb}.`));
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  protected setLedger(on: boolean): void {
    this.ledgerOn.set(on);
    if (on && !this.ledgerAccounts().length) {
      void firstValueFrom(
        this.chartApi.getList({ isActive: true, maxResultCount: 1000, skipCount: 0 }),
      )
        .then((page) => this.ledgerAccounts.set(page.items ?? []))
        .catch(() => this.ledgerAccounts.set([]));
    }
  }

  protected pickLedger(key: string, accountId: string): void {
    this.ledgerPicks.update((p) => ({ ...p, [key]: accountId }));
  }

  protected async saveSettings(): Promise<void> {
    const picks = this.ledgerPicks();
    if (this.ledgerOn() && this.ledgerFields.some((f) => !picks[f.key])) {
      this.dialogError.set('Choose all five ledger accounts, or turn ledger posting off.');
      return;
    }
    const parsed = parseRupees(this.approvalLimit());
    if (this.approvalOn() && parsed === undefined) {
      this.dialogError.set(
        'Enter the approval amount in rupees, or leave it blank for every adjustment.',
      );
      return;
    }
    const parsedPurchase = parseRupees(this.purchaseApprovalLimit());
    if (this.purchaseApprovalOn() && parsedPurchase === undefined) {
      this.dialogError.set(
        'Enter the order approval amount in rupees, or leave it blank for every order.',
      );
      return;
    }
    const purchaseLimit = this.purchaseApprovalOn() ? (parsedPurchase ?? 0) : null;
    const limit = this.approvalOn() ? (parsed ?? 0) : null;
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      this.settings.set(
        await firstValueFrom(
          this.api.updateSettings({
            keptIn: this.kept(),
            defaultLocationId: this.defaultLocation() || null,
            issueOnWin: this.issueOnWin(),
            defaultCostingMethod: this.costingDefault(),
            postGoodsReceipts: this.postGoodsReceipts(),
            adjustmentApprovalLimitInPaise: limit,
            purchaseApprovalLimitInPaise: purchaseLimit,
            separateApprovals: this.separateApprovals(),
            countEveryDays:
              Number(this.countDays()) > 0 ? Math.floor(Number(this.countDays())) : null,
            expiryAlertDays:
              Number.isInteger(Number(this.expiryDays())) && Number(this.expiryDays()) > 0
                ? Number(this.expiryDays())
                : null,
            ledger: {
              on: this.ledgerOn(),
              stockAccountId: picks['stock'] || null,
              goodsReceivedAccountId: picks['goodsReceived'] || null,
              costOfSalesAccountId: picks['costOfSales'] || null,
              stockAdjustmentAccountId: picks['adjustments'] || null,
              priceVarianceAccountId: picks['priceVariance'] || null,
            },
          }),
        ),
      );
      await this.load();
      this.settingsOpen.set(false);
      this.notice.set('Stock settings saved.');
    } catch (e: unknown) {
      this.dialogError.set(problem(e, 'The settings could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }
}

function problem(e: unknown, fallback: string): string {
  return readApiError(e, fallback);
}
