import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { SERVER_FAULT_LOAD_HINT, statusExplanation } from '@autoreach/core/http/plain-errors';
import { ArIcon } from './icon';

/** The parts of an Angular `resource()` this component reads. */
export interface StateSource {
  isLoading(): boolean;
  error(): unknown;
  hasValue(): boolean;
  reload(): boolean | void;
}

export type ArStateKind = 'loading' | 'error' | 'empty' | 'ready';

/**
 * Which state to show. A reload keeps the old content on screen instead of flashing the spinner; a load that
 * starts from an empty default (rxResource defaultValue) shows the spinner, not "nothing here".
 */
export function stateOf(
  source: StateSource | null,
  loading: boolean,
  error: boolean,
  empty: boolean,
): ArStateKind {
  const isLoading = loading || !!source?.isLoading();
  const hasError = error || !!source?.error();
  const hasValue = source ? source.hasValue() : !isLoading;
  if (hasError && !isLoading) return 'error';
  if (isLoading && (!hasValue || empty)) return 'loading';
  if (empty) return 'empty';
  return 'ready';
}

/**
 * One way to show a section's loading, empty and error states, so every screen
 * says the same things and every failed load can be retried.
 *
 *   <ar-state [for]="ordersResource" what="orders" [empty]="!orders().length"
 *             emptyTitle="No orders yet" emptyHint="Orders appear here once a quotation is accepted.">
 *     <button ar-button variant="primary" arStateAction routerLink="/orders/new">New order</button>
 *     …the list…
 *   </ar-state>
 *
 * - `for` takes a `resource()`; its loading/error flags are used and Retry calls `reload()`.
 *   Pages without a resource pass `loading` / `error` and handle `(retry)`.
 * - Content marked `arStateAction` is the empty state's button; everything else is shown when ready.
 */
@Component({
  selector: 'ar-state',
  imports: [ArIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.aria-busy]': "kind() === 'loading'" },
  template: `
    @switch (kind()) {
      @case ('loading') {
        <div class="st st--loading" role="status">
          <span class="st__spin" aria-hidden="true"></span>
          <span>Loading{{ what() ? ' ' + what() : '' }}…</span>
        </div>
      }
      @case ('error') {
        <div class="st st--error" role="alert">
          <ar-icon name="alert" [size]="20" />
          <p class="st__title">{{ errorTitle() || 'Couldn’t load ' + (what() || 'this') + '.' }}</p>
          <p class="st__hint">{{ errorHint() }}</p>
          <button type="button" class="st__retry" (click)="doRetry()">Try again</button>
        </div>
      }
      @case ('empty') {
        <div class="st st--empty" role="status">
          <p class="st__title">
            {{ emptyTitle() || (what() ? 'No ' + what() + ' yet.' : 'Nothing here yet.') }}
          </p>
          @if (emptyHint()) {
            <p class="st__hint">{{ emptyHint() }}</p>
          }
          <div class="st__action"><ng-content select="[arStateAction]" /></div>
        </div>
      }
    }
    @if (kind() === 'ready') {
      <ng-content />
    }
  `,
  styles: `
    :host {
      display: contents;
    }
    .st {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: var(--ar-space-1h);
      min-height: 160px;
      padding: var(--ar-space-7) var(--ar-space-4);
      text-align: center;
      font: 400 var(--ar-fs-md)/1.5 var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .st--loading {
      flex-direction: row;
      gap: var(--ar-space-2h);
    }
    .st__spin {
      width: 18px;
      height: 18px;
      border: 2px solid var(--ar-line-200);
      border-top-color: var(--ar-blue-600, #2563eb);
      border-radius: 50%;
      animation: st-spin 0.8s linear infinite;
    }
    @keyframes st-spin {
      to {
        transform: rotate(360deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .st__spin {
        animation: none;
      }
    }
    .st--error ar-icon {
      color: var(--ar-bad-600);
    }
    .st__title {
      margin: 0;
      font: 600 var(--ar-fs-lg) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .st__hint {
      margin: 0;
      max-width: 46ch;
    }
    .st__action:empty {
      display: none;
    }
    .st__action {
      margin-top: var(--ar-space-2);
    }
    .st__retry {
      margin-top: var(--ar-space-2);
      height: var(--ar-control-h);
      padding: 0 var(--ar-space-3h);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-control);
      background: var(--ar-white);
      color: var(--ar-ink-900);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      cursor: pointer;
    }
    .st__retry:hover {
      background: var(--ar-bg-100);
    }
    .st__retry:focus-visible {
      outline: none;
      box-shadow: var(--ar-focus-ring);
    }
  `,
})
export class ArState {
  readonly for = input<StateSource | null>(null);
  /** Plural noun for the messages: "Loading orders…", "Couldn't load orders." */
  readonly what = input('');
  readonly loading = input(false);
  readonly error = input(false);
  readonly empty = input(false);
  readonly emptyTitle = input<string | null>(null);
  readonly emptyHint = input<string | null>(null);
  readonly errorTitle = input<string | null>(null);
  readonly retry = output<void>();

  protected readonly kind = computed(() =>
    stateOf(this.for(), this.loading(), this.error(), this.empty()),
  );

  /** Says what is likely wrong when the failure carries a status; otherwise the usual connection advice. */
  protected readonly errorHint = computed(() => {
    const status = (this.for()?.error() as { status?: number } | null | undefined)?.status;
    if (typeof status === 'number' && status >= 500) return SERVER_FAULT_LOAD_HINT;
    if (status === 401 || status === 403 || status === 404 || status === 429) {
      return statusExplanation(status).content;
    }
    return 'Check your connection, then try again. Nothing you saved has been lost.';
  });

  protected doRetry(): void {
    this.for()?.reload();
    this.retry.emit();
  }
}
