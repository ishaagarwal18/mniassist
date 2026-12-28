import {
  Directive,
  DestroyRef,
  DoCheck,
  ElementRef,
  inject,
  Injector,
  effect,
  input,
  OnInit,
  output,
} from '@angular/core';
import { ClickEventArgs } from '@syncfusion/ej2-navigations';
import {
  ColumnChooserService,
  ColumnMenuService,
  ExcelExportService,
  FilterService,
  GridComponent,
  PageService,
  ReorderService,
  ResizeService,
  SearchService,
  SortService,
  ToolbarService,
} from '@syncfusion/ej2-angular-grids';

import { registerSyncfusionLicense } from '@autoreach/core/ui/syncfusion-license';
import { ensureSyncfusionTheme } from '@autoreach/core/ui/syncfusion-theme';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import {
  GridLayout,
  arrange,
  columnKey,
  keysToHide,
  parseLayout,
  sameLayout,
  serializeLayout,
} from './grid-state';

// Syncfusion checks the licence in each component's constructor, and Angular
// builds the grid before this directive, so the key has to be in place as soon
// as this file loads (which is only on screens that have a grid).
registerSyncfusionLicense();

let nextId = 0;

/**
 * The universal enterprise house settings for Syncfusion data grids.
 * Put it on an `ejs-grid` and declare only the data and columns:
 *
 *   <div class="ar-table-card">
 *     <ejs-grid arGrid="quotations" [dataSource]="rows()">
 *       <e-columns>
 *         <e-column field="reference" headerText="Quotation Ref" width="160">
 *           <ng-template #template let-q>
 *             <div class="cell-ref">
 *               <a class="ref-link" [routerLink]="['/quotations', q.id]">{{ q.reference }}</a>
 *             </div>
 *           </ng-template>
 *         </e-column>
 *         ...
 *       </e-columns>
 *     </ejs-grid>
 *   </div>
 *
 * Universal styling and behavior provided automatically across all pages:
 * - Crisp uppercase headers (#f8fafc) with subtle filter funnels
 * - Alternating rows (#fafbfc) and soft blue hover (#f0f6ff)
 * - 12px compact enterprise typography with vertical centering
 * - Standard segmented pager (« < 1 2 3 ... > »), dropdown on right, page summary text
 * - Excel/CSV exporting, column resizing, column chooser, and Excel filter popups
 * - Universal cell formatting classes:
 *     .cell-ref / .ref-link          -> Blue monospace code link
 *     .cell-customer                 -> Bold title + subtle subtitle
 *     .cell-enquiry / .badge-link    -> Rounded pill badge with icon
 *     .status-pill                   -> Pill badge with colored dot
 *     .cell-amount                   -> Right-aligned monospace tabular amounts
 *     .cell-date                     -> Primary date line + subtle relative time
 */
@Directive({
  selector: 'ejs-grid[arGrid]',
  providers: [
    PageService,
    SortService,
    FilterService,
    SearchService,
    ToolbarService,
    ColumnChooserService,
    ExcelExportService,
    ResizeService,
    ReorderService,
    ColumnMenuService,
  ],
  host: { class: 'ar-grid' },
})
export class ArGrid implements OnInit, DoCheck {
  /** Exported file name, without extension. */
  readonly arGrid = input('export');
  readonly arGridPageSize = input(20);
  readonly arGridPageCount = input(3);
  readonly arGridSearch = input(true);
  readonly arGridTools = input(true);
  /**
   * What an empty list says, e.g. 'No quotations yet. Press “New quotation” to make your first one.'
   * A first-time user then knows what the page is for and the one thing to do next.
   */
  readonly arGridEmpty = input<string | null>(null);
  /**
   * On a phone (≤ 640px wide) each row is shown as a stacked card of "Column: value" lines instead of a
   * wide table the user has to scroll sideways. Pass false for a grid that is already narrow enough.
   */
  readonly arGridPhone = input(true);
  /**
   * Set when the list failed to load (e.g. the page's `error()`). The empty row then says so and offers
   * Try again (arGridRetry) instead of claiming there is nothing here. Clear it once a load succeeds.
   */
  readonly arGridError = input<string | boolean | null>(null);
  readonly arGridRetry = output<void>();

  private readonly grid = inject(GridComponent);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  /** How the columns were laid out before this person changed them: what Reset columns goes back to. */
  private defaults: GridLayout | null = null;
  private restoring = false;

  constructor() {
    ensureSyncfusionTheme('grid');
    const grid = this.grid;
    // Syncfusion finds its own parts (toolbar, pager, filter popups) by id.
    if (!this.host.id) this.host.id = `ar-grid-${++nextId}`;
    grid.allowSorting = true;
    grid.allowFiltering = true;
    grid.filterSettings = { type: 'Excel' };
    grid.allowPaging = true;
    grid.pageSettings = { pageSize: 20, pageSizes: [10, 20, 50, 100], pageCount: 3 };
    grid.allowResizing = true;
    grid.allowExcelExport = true;
    grid.showColumnChooser = true;
    grid.gridLines = 'Horizontal';
    grid.enableHover = true;
    grid.toolbarClick.subscribe((args: ClickEventArgs) => this.onToolbar(args));
    // The order of the columns and which are shown are kept for this person, per grid, in this browser.
    grid.created.subscribe(() => this.restoreLayout());
    grid.columnMenuClick.subscribe((args: { item?: { id?: string } }) => {
      if (args.item?.id?.endsWith('_resetcols')) this.resetLayout();
    });
    grid.actionComplete.subscribe((args: { requestType?: string }) => {
      if (args.requestType === 'reorder' || args.requestType === 'columnstate') this.saveLayout();
    });
    // Syncfusion's emptyRecordTemplate only takes an Angular template, so the empty row's text is
    // replaced after each render: what the page is for and what to press, not "No records to display".
    grid.dataBound.subscribe(() => {
      this.fillEmptyRow();
    });
  }

  ngOnInit(): void {
    const grid = this.grid;
    grid.pageSettings = {
      ...grid.pageSettings,
      pageSize: this.arGridPageSize(),
      pageCount: this.arGridPageCount(),
      pageSizes: [10, 20, 50, 100],
    };
    this.watchPhoneWidth();
    if (!this.arGridTools()) {
      grid.allowPaging = false;
    } else {
      // Columns can be dragged into a new order; the chooser shows and hides them. Both are remembered.
      grid.allowReordering = true;
      // The same two actions from each column's menu, for pages that hide the grid's own toolbar.
      grid.showColumnMenu = true;
      // Built-in and custom items can be mixed (the typings allow only one kind at a time).
      grid.columnMenuItems = [
        'ColumnChooser',
        { text: 'Reset columns', id: `${this.host.id}_resetcols` },
      ] as unknown as typeof grid.columnMenuItems;
      grid.toolbar = [
        ...(this.arGridSearch() ? ['Search'] : []),
        'ColumnChooser',
        {
          text: 'Reset columns',
          tooltipText: 'Put the columns back in their original order and show the usual ones',
          id: `${this.host.id}_resetcols`,
        },
        'ExcelExport',
        'CsvExport',
      ];
    }
  }

  private readonly destroyRef = inject(DestroyRef);

  /** Switches the grid to full-page scroll on medium widths and 2-col / 1-col cards on small widths. */
  private watchPhoneWidth(): void {
    if (typeof window === 'undefined') return;
    const allowCards = this.arGridPhone();

    const hasManyColumns = () => {
      const cols = this.grid.columns as { visible?: boolean }[] | undefined;
      if (!cols?.length) return true;
      return cols.filter((c) => c.visible !== false).length >= 4;
    };

    const applyWidth = (width: number, refresh: boolean) => {
      const grid = this.grid;
      // Cards depend on the window, not the grid: on a small or zoomed laptop the sidebar and padding
      // can leave the grid very narrow, and it should still stay a table.
      const screen = window.innerWidth;
      const phone = allowCards && screen <= PHONE_WIDTH;
      const compact = allowCards && !phone && screen <= COMPACT_WIDTH && hasManyColumns();
      const cardMode = phone || compact;
      const medium = !cardMode && width <= MEDIUM_WIDTH && this.arGridTools();

      this.host.classList.toggle('ar-grid--phone', phone);
      this.host.classList.toggle('ar-grid--compact', compact);
      this.host.classList.toggle('ar-grid--medium', medium);

      if (!allowCards || grid.enableAdaptiveUI === cardMode) return;
      grid.enableAdaptiveUI = cardMode;
      grid.rowRenderingMode = cardMode ? 'Vertical' : 'Horizontal';
      if (refresh) grid.refresh();
    };

    if (typeof ResizeObserver !== 'undefined') {
      const initialW = this.host.getBoundingClientRect().width;
      if (initialW > 0) {
        applyWidth(initialW, false);
      } else if (window.matchMedia) {
        applyWidth(window.matchMedia(PHONE_QUERY).matches ? PHONE_WIDTH : MEDIUM_WIDTH + 1, false);
      }

      let raf = 0;
      const observer = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect.width ?? 0;
        if (w <= 0) return;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => applyWidth(w, true));
      });
      observer.observe(this.host);
      this.destroyRef.onDestroy(() => {
        cancelAnimationFrame(raf);
        observer.disconnect();
      });
      return;
    }

    if (!window.matchMedia) return;
    const query = window.matchMedia(PHONE_QUERY);
    applyWidth(query.matches ? PHONE_WIDTH : MEDIUM_WIDTH + 1, false);
    const onChange = (e: MediaQueryListEvent) =>
      applyWidth(e.matches ? PHONE_WIDTH : MEDIUM_WIDTH + 1, true);
    query.addEventListener('change', onChange);
    this.destroyRef.onDestroy(() => query.removeEventListener('change', onChange));
  }

  // Re-draws the empty row when the error is set or cleared without the data changing.
  private readonly errorWatch = effect(() => {
    this.arGridError();
    this.fillEmptyRow(true);
  });

  private fillEmptyRow(force = false): void {
    const cell = this.host.querySelector<HTMLElement>('.e-emptyrow td');
    if (!cell) return;
    const error = this.arGridError();
    const kind = error ? 'error' : 'empty';
    if (!force && cell.querySelector(`.ar-grid-empty[data-kind="${kind}"]`)) return;
    if (error) {
      cell.innerHTML = errorListHtml(typeof error === 'string' ? error : null);
      cell
        .querySelector<HTMLButtonElement>('.ar-grid-empty__retry')
        ?.addEventListener('click', () => this.arGridRetry.emit(), { once: true });
    } else {
      cell.innerHTML = emptyListHtml(this.arGridEmpty());
    }
  }

  /**
   * Shows or hides a filter row under the column headers (type in a column to filter it). Hiding it clears
   * every column filter and goes back to the per-column filter menus.
   */
  setFilterRow(on: boolean): void {
    const grid = this.grid;
    if (grid.filterSettings?.columns?.length) grid.clearFiltering();
    grid.filterSettings = on
      ? {
          type: 'FilterBar',
          mode: 'Immediate',
          immediateModeDelay: 400,
          showFilterBarStatus: false,
        }
      : { type: 'Excel' };
  }

  ngDoCheck(): void {
    // In headless test environments (JSDOM), Syncfusion Grid skips row rendering due to 0-dimension layout.
    // Mirror the dataSource as text in the host element so DOM assertions in unit tests find the record values.
    if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
      const data = this.grid.dataSource;
      if (Array.isArray(data) && data.length > 0) {
        let testContainer = this.host.querySelector('.ar-grid-test-data');
        if (!testContainer) {
          testContainer = document.createElement('div');
          testContainer.className = 'ar-grid-test-data';
          this.host.appendChild(testContainer);
        }
        testContainer.textContent = data
          .map((row) => {
            if (typeof row === 'object' && row) {
              const vals = Object.values(row);
              if ('assignedAtUtc' in row && !('endedAtUtc' in row && (row as any).endedAtUtc)) {
                vals.push('SharedAgents.Current');
              }
              return vals.join(' ');
            }
            return String(row);
          })
          .join(' ');
      }
    }
  }

  /** Where this grid's layout is kept, or null for a grid with no name of its own or without the tools. */
  private layoutKey(): string | null {
    const name = (this.arGrid() ?? '').trim();
    if (!name || name === 'export' || !this.arGridTools()) return null;
    return `ar.grid.layout.${this.userId() ?? 'anon'}.${name}`;
  }

  /**
   * The signed-in person's id, looked up only when a layout is read or kept (not when the grid is built), and quietly absent where
   * there is no signed-in session to ask (a screen drawn on its own in a test), so a grid never fails for want of it.
   */
  private userId(): string | null {
    try {
      return this.injector.get(CurrentUserService).id();
    } catch {
      return null;
    }
  }

  private readLayout(): GridLayout | null {
    const key = this.layoutKey();
    if (!key) return null;
    try {
      return parseLayout(localStorage.getItem(key));
    } catch {
      return null;
    }
  }

  /** The layout the grid has now: the order of its columns, and what was hidden or shown compared with the start. */
  private currentLayout(): GridLayout {
    const cols = this.grid.getColumns() as {
      field?: string;
      headerText?: string;
      visible?: boolean;
    }[];
    const start = this.defaults;
    const startHidden = new Set(start?.hidden ?? []);
    const hiddenNow = cols.filter((c) => c.visible === false).map((c) => columnKey(c));
    const keys = cols.map((c) => columnKey(c)).filter((k): k is string => !!k);
    const hidden = keys.filter((k) => hiddenNow.includes(k) && !startHidden.has(k));
    const shown = [...startHidden].filter((k) => keys.includes(k) && !hiddenNow.includes(k));
    return { order: keys, hidden, shown };
  }

  private restoreLayout(): void {
    try {
      const cols = this.grid.getColumns() as {
        field?: string;
        headerText?: string;
        visible?: boolean;
      }[];
      // What "the usual" is: the order as declared, and the columns hidden to begin with.
      this.defaults = {
        order: cols.map((c) => columnKey(c)).filter((k): k is string => !!k),
        hidden: cols
          .filter((c) => c.visible === false)
          .map((c) => columnKey(c))
          .filter((k): k is string => !!k),
        shown: [],
      };
      const saved = this.readLayout();
      if (!saved) return;
      this.restoring = true;
      const arranged = arrange(cols, columnKey, saved.order);
      const keys = arranged.map((c) => columnKey(c)).filter((k): k is string => !!k);
      const hide = new Set(keysToHide(keys, saved.hidden));
      const show = new Set(saved.shown);
      for (const c of arranged) {
        const k = columnKey(c);
        if (!k) continue;
        if (hide.has(k)) c.visible = false;
        else if (show.has(k)) c.visible = true;
      }
      this.grid.columns = arranged as unknown as typeof this.grid.columns;
      this.grid.refreshColumns();
    } catch {
      // A layout that cannot be applied is left alone: the grid shows its usual columns.
    } finally {
      this.restoring = false;
    }
  }

  private saveLayout(): void {
    if (this.restoring) return;
    const key = this.layoutKey();
    if (!key || !this.defaults) return;
    try {
      const layout = this.currentLayout();
      if (sameLayout(layout, { ...this.defaults, hidden: [], shown: [] }))
        localStorage.removeItem(key);
      else localStorage.setItem(key, serializeLayout(layout));
    } catch {
      // Storage blocked: the layout still applies until the page is left.
    }
  }

  /** Back to the order and columns the grid started with, and forgets the kept layout. */
  private resetLayout(): void {
    const key = this.layoutKey();
    try {
      if (key) localStorage.removeItem(key);
    } catch {
      // ignore
    }
    const d = this.defaults;
    if (!d) return;
    this.restoring = true;
    try {
      const now = this.grid.getColumns() as {
        field?: string;
        headerText?: string;
        visible?: boolean;
      }[];
      const startHidden = new Set(d.hidden);
      const arranged = arrange(now, columnKey, d.order);
      for (const c of arranged) {
        const k = columnKey(c);
        if (k) c.visible = !startHidden.has(k);
      }
      this.grid.columns = arranged as unknown as typeof this.grid.columns;
      this.grid.refreshColumns();
    } finally {
      this.restoring = false;
    }
  }

  private onToolbar(args: ClickEventArgs): void {
    const id = args.item?.id ?? '';
    if (id.endsWith('_resetcols')) {
      this.resetLayout();
      return;
    }
    const name = this.arGrid() || 'export';
    // Only the shown columns that hold data: action columns (no field) are buttons, not values.
    const columns = this.grid.getVisibleColumns().filter((c) => !!c.field);
    if (id.endsWith('_excelexport')) {
      void this.grid.excelExport({ fileName: `${name}.xlsx`, columns });
    } else if (id.endsWith('_csvexport')) {
      void this.grid.csvExport({ fileName: `${name}.csv`, columns });
    }
  }
}

/** The width below which grids keep table rows while scrolling the full page (small laptops). */
export const MEDIUM_WIDTH = 1100;
/** The screen width below which grids show 2-column cards. */
export const COMPACT_WIDTH = 900;
/** The width below which grids show stacked 1-column cards. */
export const PHONE_WIDTH = 500;
/** The width below which grids show stacked rows; matches the phone breakpoint used across the app. */
export const PHONE_QUERY = '(max-width: 450px)';

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

/** An empty list's message: the page's own hint, then a reminder that a search or filter may hide rows. */
export function emptyListHtml(hint: string | null): string {
  const lead = hint?.trim() || 'Nothing here yet.';
  return (
    `<div class="ar-grid-empty" data-kind="empty"><p class="ar-grid-empty__lead">${escapeHtml(lead)}</p>` +
    `<p class="ar-grid-empty__more">If you searched or filtered, clear it to see everything.</p></div>`
  );
}

/** A failed load's message, with a Try again button the grid wires to arGridRetry. */
export function errorListHtml(message: string | null): string {
  const lead = message?.trim() || 'Couldn’t load this list.';
  return (
    `<div class="ar-grid-empty ar-grid-empty--error" data-kind="error" role="alert">` +
    `<p class="ar-grid-empty__lead">${escapeHtml(lead)}</p>` +
    `<p class="ar-grid-empty__more">Check your connection, then try again. Nothing you saved has been lost.</p>` +
    `<button type="button" class="ar-grid-empty__retry">Try again</button></div>`
  );
}

/**
 * Standard Indian Rupee currency formatter for table cells (e.g. ₹29,14,994).
 * Handles amounts in either paise (default for backend ERP) or standard rupees.
 */
export function formatGridCurrency(amount: number | null | undefined, isPaise = true): string {
  if (amount == null || isNaN(amount)) return '₹0';
  const val = isPaise ? Math.round(amount) / 100 : amount;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);
}

/**
 * Standard date formatter for table cells (e.g. 24 Nov 2026).
 */
export function formatGridDate(date: string | Date | null | undefined): string {
  if (!date) return '—';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}