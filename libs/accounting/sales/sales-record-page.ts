import { inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, firstValueFrom } from 'rxjs';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { readCustomerScope } from '@autoreach/core/util/customer-scope';
import { CockpitOriginService } from '@autoreach/layout/cockpit-origin.service';
import { PURCHASE_FORM_STYLES } from '@autoreach/operations';
import { listQuery } from './sales-records.logic';

/**
 * What a sales order's, challan's or invoice's own page (/sales/orders/<id> and the rest) has in common: it loads the record, runs an action and shows the record the API returns, and Back returns to the Customer 360 it was opened
 * from, else to the list with the customer it was showing.
 */
export abstract class SalesRecordPage<T extends { id?: string }> {
  protected readonly router = inject(Router);
  protected readonly route = inject(ActivatedRoute);
  protected readonly toasts = inject(ToastService);
  protected readonly dialogs = inject(ConfirmService);
  private readonly origin = inject(CockpitOriginService);
  private readonly scope = readCustomerScope(this.route);

  protected readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly record = signal<T | null>(null);
  protected readonly loading = signal(true);
  protected readonly problem = signal<string | null>(null);
  protected readonly busy = signal(false);

  /** The list the record lives on, e.g. /sales/orders. */
  protected abstract readonly list: string;
  /** e.g. 'This sales order'. */
  protected abstract readonly noun: string;
  protected abstract fetch(id: string): Observable<T>;

  /** Call from the subclass constructor, once its fields exist. */
  protected async load(): Promise<void> {
    try {
      const record = await firstValueFrom(this.fetch(this.id));
      if (!record) throw new Error('not found');
      this.record.set(record);
      this.loaded(record);
    } catch (e: unknown) {
      this.problem.set(readApiError(e, `${this.noun} could not be loaded.`));
    } finally {
      this.loading.set(false);
    }
  }

  /** After the record first loads: e.g. opening a form asked for in the query. */
  protected loaded(_record: T): void {}

  /**
   * Calls the API; on success shows the returned record and `done(record)` as a toast. A failure
   * is a toast too, and the record stays as it was.
   */
  protected async run(
    call: () => Observable<T>,
    done: (saved: T) => string,
    failed: string,
  ): Promise<T | null> {
    const current = this.record();
    if (!current) return null;
    this.busy.set(true);
    try {
      const saved = await firstValueFrom(call());
      this.record.set(saved);
      this.toasts.success(done(saved));
      // What happened to stock (dispatching a challan, issuing a direct invoice): only said when there is something to know.
      const stockNote = (saved as { stockNote?: string | null }).stockNote;
      if (stockNote) this.toasts.warning(stockNote, 'Stock');
      return saved;
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, failed));
      return null;
    } finally {
      this.busy.set(false);
    }
  }

  /** Asks first, then cancels the record and shows it as the API returns it. */
  protected async cancelRecord(
    name: string,
    consequence: string,
    call: () => Observable<T>,
  ): Promise<void> {
    if (
      !(await this.dialogs.confirm({
        title: `Cancel ${name}?`,
        message: consequence,
        confirmText: 'Cancel it',
        cancelText: 'Keep it',
        tone: 'danger',
      }))
    )
      return;
    await this.run(call, () => `${name} cancelled.`, `${name} could not be cancelled.`);
  }

  /** Asks first, then deletes the record and returns to the list. */
  protected async deleteRecord(name: string, call: () => Observable<unknown>): Promise<void> {
    if (
      !(await this.dialogs.delete(
        name.toLowerCase().startsWith('draft') ? 'draft' : 'record',
        name,
      ))
    )
      return;
    this.busy.set(true);
    try {
      await firstValueFrom(call());
      this.toasts.success(`${name} deleted.`);
      this.back();
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, `${name} could not be deleted.`));
    } finally {
      this.busy.set(false);
    }
  }

  /** Opens another record's page (a challan or invoice raised from this one). */
  protected async open(
    call: () => Observable<{ id?: string }>,
    path: string,
    failed: string,
  ): Promise<void> {
    this.busy.set(true);
    try {
      const created = await firstValueFrom(call());
      void this.router.navigate(created.id ? [path, created.id] : [path]);
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, failed));
    } finally {
      this.busy.set(false);
    }
  }

  protected customer360(contactId: string): void {
    void this.router.navigate(['/contacts', contactId, '360']);
  }

  protected back(): void {
    const list = this.router
      .createUrlTree([this.list], { queryParams: listQuery(this.scope) })
      .toString();
    void this.router.navigateByUrl(this.origin.returnUrl(list));
  }
}

/** The record pages: the "new" pages' layout (cards, sticky action bar) plus the read-only blocks. */
export const SALES_RECORD_STYLES = [
  PURCHASE_FORM_STYLES,
  `
    @use 'breakpoints' as bp;
    .sr-muted {
      color: var(--ar-ink-500);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .si-words {
      margin: 12px 0 0;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .si-text {
      margin-top: 14px;
    }
    .si-text h3 {
      margin: 0 0 4px;
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--ar-ink-500);
    }
    .si-text p {
      margin: 0;
      white-space: pre-line;
      font: 400 var(--ar-fs-sm) / 1.5 var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .sr-label {
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--ar-ink-500);
    }
    .sr-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      flex-wrap: wrap;
    }
    .sr-head h2 {
      margin: 2px 0;
      font: 600 var(--ar-fs-xl) var(--ar-font-sans);
    }
    .sr-money {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 10px;
    }
    .sr-money > div {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 0.7rem 0.9rem;
      border-radius: var(--ar-radius-inset);
      border: 1px solid var(--ar-line-100);
      border-left: 4px solid var(--ar-line-200);
    }
    .sr-money span {
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--ar-ink-500);
    }
    .sr-money strong {
      font: 700 var(--ar-fs-xl) var(--ar-font-sans);
      font-variant-numeric: tabular-nums;
    }
    .sr-money .sr-due {
      border-left-color: var(--ar-amber-500);
    }
    .sr-money .sr-paid {
      border-left-color: var(--ar-good-600, #067647);
    }
    .sr-facts {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 12px;
    }
    .sr-box {
      padding: 0.8rem 1rem;
      border-radius: var(--ar-radius-inset);
      background: var(--ar-bg-50);
      border: 1px solid var(--ar-line-100);
    }
    .sr-box h3 {
      margin: 0 0 8px;
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--ar-ink-500);
    }
    .sr-box dl {
      margin: 0;
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 4px 16px;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .sr-box dt {
      color: var(--ar-ink-500);
    }
    .sr-box dd {
      margin: 0;
      white-space: pre-line;
    }
    .sr-table {
      overflow-x: auto;
    }
    .sr-table table {
      width: 100%;
      border-collapse: collapse;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .sr-table th {
      padding: 0.55rem 0.8rem;
      text-align: left;
      background: var(--ar-bg-50);
      border-bottom: 1px solid var(--ar-line-200);
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--ar-ink-500);
    }
    .sr-table td {
      padding: 0.6rem 0.8rem;
      border-bottom: 1px solid var(--ar-line-100);
      vertical-align: top;
    }
    .sr-table .sr-sub {
      display: block;
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-xs);
    }
    .num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .sr-good {
      color: var(--ar-good-700, #067647);
    }
    .sr-bad {
      color: var(--ar-bad-600, #b42318);
    }
    .sr-form {
      border-color: var(--ar-blue-200);
    }
    .sr-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }
    @include bp.small {
      .pf__grid {
        grid-template-columns: minmax(0, 1fr);
      }
      .pf__span2 {
        grid-column: auto;
      }
      .pf__bar {
        flex-wrap: wrap;
      }
    }
  `,
];
