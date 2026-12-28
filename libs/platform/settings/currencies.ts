import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { PermissionService } from '@abp/ng.core';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { CurrencyStore } from '@autoreach/core/services/currency.store';
import { convertMinor, formatMoney, minorUnits } from '@autoreach/core/util/money';
import { ArTopbar } from '@autoreach/layout/topbar';
import { CurrencyService } from '@autoreach/api/business/currency.service';
import type { CurrencyOptionDto, WorkspaceCurrenciesDto } from '@autoreach/api/business/models';
import { ArBanner, ArButton } from '@autoreach/ui';

/**
 * The workspace's currencies: the one it reports in, the others it quotes and invoices in, and what each is worth in the base.
 * Documents keep the currency they were made in; the rates only matter when amounts in different currencies are added together.
 */
@Component({
  selector: 'ar-currencies',
  imports: [ArTopbar, ArButton, ArBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Currencies"
      subtitle="What you report in, and the other currencies you work in"
      help="The base currency is what totals and reports are shown in. Add the other currencies you quote or invoice in and say what one unit of each is worth in your base currency. A document keeps the currency it was made in; the rates are only used to add amounts from different currencies together."
    >
      @if (canEdit()) {
        <button ar-button variant="primary" [disabled]="busy() || loading()" (click)="save()">
          {{ busy() ? 'Saving…' : 'Save' }}
        </button>
      }
    </ar-topbar>

    <form class="cur ar-scroll" (submit)="$event.preventDefault(); save()">
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      @if (!canEdit()) {
        <ar-banner tone="teal"
          >Only someone who manages the workspace can change the currencies.</ar-banner
        >
      }

      <section class="block">
        <h2 class="block__t">Base currency</h2>
        <label class="fld">
          <span class="fld__k">Reporting currency</span>
          <select
            class="ar-field__input"
            [disabled]="!canEdit()"
            (change)="setBase($any($event.target).value)"
          >
            @for (c of catalog(); track c.code) {
              <option [value]="c.code" [selected]="c.code === base()">
                {{ c.code }} · {{ c.name }}
              </option>
            }
          </select>
          @if (baseChanged()) {
            <span class="fld__hint"
              >Changing the base clears the saved rates: they are all measured against it. Enter
              them again below.</span
            >
          }
        </label>
      </section>

      <section class="block">
        <h2 class="block__t">Other currencies</h2>
        <div class="chips">
          @for (c of catalog(); track c.code) {
            @if (c.code !== base()) {
              <label class="chip" [class.chip--on]="isEnabled(c.code)">
                <input
                  type="checkbox"
                  [disabled]="!canEdit()"
                  [checked]="isEnabled(c.code)"
                  (change)="toggle(c.code)"
                />
                {{ c.code }}
              </label>
            }
          }
        </div>
      </section>

      @if (enabled().length) {
        <section class="block">
          <h2 class="block__t">Rates</h2>
          <p class="fld__hint">
            How many {{ base() }} one unit of each currency is worth.
            @if (updatedLabel(); as u) {
              Last saved {{ u }}.
            }
          </p>
          <div class="rates">
            @for (code of enabled(); track code) {
              <label class="rate">
                <span class="rate__k">1 {{ code }} =</span>
                <input
                  class="ar-field__input ar-mono"
                  inputmode="decimal"
                  [readOnly]="!canEdit()"
                  [attr.aria-invalid]="!!rateProblem(code)"
                  [value]="rateText()[code] ?? ''"
                  (input)="setRate(code, $any($event.target).value)"
                />
                <span class="rate__u">{{ base() }}</span>
                @if (rateProblem(code); as p) {
                  <span class="fld__bad">{{ p }}</span>
                } @else if (example(code); as ex) {
                  <span class="fld__hint">{{ ex }}</span>
                }
              </label>
            }
          </div>
        </section>
      }
    </form>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 0;
    }
    .cur {
      flex: 1;
      min-height: 0;
      padding: var(--ar-space-4h) var(--ar-space-6) var(--ar-space-7);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-4);
      max-width: var(--ar-page-form);
    }
    .block {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-5) var(--ar-space-6);
    }
    .block__t {
      margin: 0 0 var(--ar-space-3h);
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .fld {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1);
      max-width: 360px;
    }
    .fld__k {
      font: 500 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .fld__hint,
    .fld__bad {
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .fld__bad {
      color: var(--ar-red-600, #b91c1c);
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-2);
    }
    .chip {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-1h);
      padding: var(--ar-space-1h) var(--ar-space-3);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-pill);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
      cursor: pointer;
    }
    .chip--on {
      border-color: var(--ar-teal-500, #0d9488);
      background: var(--ar-teal-50, #f0fdfa);
      color: var(--ar-ink-900);
    }
    .rates {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3);
    }
    .rate {
      display: grid;
      grid-template-columns: 90px 160px 50px 1fr;
      align-items: center;
      gap: var(--ar-space-2);
    }
    .rate__k,
    .rate__u {
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    [aria-invalid='true'] {
      border-color: var(--ar-red-500, #ef4444);
    }
  `,
})
export class ArCurrencies {
  private readonly api = inject(CurrencyService);
  private readonly store = inject(CurrencyStore);
  private readonly toasts = inject(ToastService);
  private readonly permissions = inject(PermissionService);

  protected readonly canEdit = grantedPolicy(
    'AutoReach.Branding.Manage || AutoReach.Administration.ManageTenants',
    this.permissions,
  );

  private readonly saved = signal<WorkspaceCurrenciesDto | null>(null);
  protected readonly base = signal('INR');
  protected readonly enabled = signal<string[]>([]);
  protected readonly rateText = signal<Record<string, string | undefined>>({});
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly catalog = computed<CurrencyOptionDto[]>(() => this.saved()?.catalog ?? []);
  protected readonly baseChanged = computed(
    () => !!this.saved() && this.base() !== this.saved()!.baseCurrency,
  );
  protected readonly updatedLabel = computed(() => {
    const at = this.saved()?.ratesUpdatedAtUtc;
    return at
      ? new Date(at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
      : null;
  });

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.apply(await firstValueFrom(this.api.get()));
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The currencies could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }

  private apply(dto: WorkspaceCurrenciesDto): void {
    this.saved.set(dto);
    this.base.set(dto.baseCurrency);
    this.enabled.set([...dto.enabled]);
    this.rateText.set(Object.fromEntries(dto.rates.map((r) => [r.code, String(r.rate)])));
  }

  protected isEnabled(code: string): boolean {
    return this.enabled().includes(code);
  }

  protected toggle(code: string): void {
    this.enabled.update((list) =>
      list.includes(code) ? list.filter((c) => c !== code) : [...list, code],
    );
  }

  protected setBase(code: string): void {
    this.base.set(code);
    this.enabled.update((list) => list.filter((c) => c !== code));
    if (this.baseChanged()) this.rateText.set({});
    else if (this.saved()) {
      this.rateText.set(
        Object.fromEntries(this.saved()!.rates.map((r) => [r.code, String(r.rate)])),
      );
    }
  }

  protected setRate(code: string, text: string): void {
    this.rateText.update((m) => ({ ...m, [code]: text }));
  }

  private rateOf(code: string): number | null {
    const n = Number((this.rateText()[code] ?? '').trim());
    return Number.isFinite(n) && n > 0 && n < 1_000_000 ? n : null;
  }

  protected rateProblem(code: string): string | null {
    const text = (this.rateText()[code] ?? '').trim();
    if (!text) return `Enter what 1 ${code} is worth in ${this.base()}.`;
    return this.rateOf(code) === null ? 'Enter a number above 0, like 83.25.' : null;
  }

  protected example(code: string): string | null {
    const rate = this.rateOf(code);
    if (rate === null) return null;
    const hundred = 100 * 10 ** minorUnits(code);
    const inBase = convertMinor(hundred, code, this.base(), this.base(), { [code]: rate });
    return inBase === null
      ? null
      : `So ${formatMoney(hundred, code)} = ${formatMoney(inBase, this.base())}`;
  }

  protected async save(): Promise<void> {
    if (!this.canEdit() || this.busy()) return;
    const missing = this.enabled().find((c) => this.rateProblem(c));
    if (missing) {
      this.error.set(this.rateProblem(missing));
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      const dto = await firstValueFrom(
        this.api.update({
          baseCurrency: this.base(),
          enabled: this.enabled(),
          rates: this.enabled().map((code) => ({ code, rate: this.rateOf(code)! })),
        }),
      );
      this.apply(dto);
      this.store.set(dto);
      this.toasts.success('Currencies saved.');
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The currencies could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }
}
