import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CurrencyService } from '@autoreach/api/business/currency.service';
import type { CurrencyOptionDto, WorkspaceCurrenciesDto } from '@autoreach/api/business/models';
import { convertMinor, currencySymbol, formatMoney } from '../util/money';

/**
 * The workspace's currencies: the one it reports in (the base), the others it works in and the rates between them. Screens that show
 * a stored amount use `format`; with no currency given it is the base. Until the first load it is rupees, as the app always was.
 */
@Injectable({ providedIn: 'root' })
export class CurrencyStore {
  private readonly api = inject(CurrencyService);
  private readonly state = signal<WorkspaceCurrenciesDto | null>(null);
  private loading: Promise<void> | null = null;

  readonly loaded = computed(() => this.state() !== null);
  readonly baseCurrency = computed(() => this.state()?.baseCurrency ?? 'INR');
  readonly enabled = computed(() => this.state()?.enabled ?? []);
  /** The base first, then the others the workspace listed: what a currency picker offers. */
  readonly choices = computed(() => [this.baseCurrency(), ...this.enabled()]);
  readonly catalog = computed<CurrencyOptionDto[]>(() => this.state()?.catalog ?? []);
  readonly missingRates = computed(() => this.state()?.missingRates ?? []);
  readonly ratesUpdatedAtUtc = computed(() => this.state()?.ratesUpdatedAtUtc ?? null);
  /** More than the base in play: screens show a currency picker only then. */
  readonly isMulti = computed(() => this.enabled().length > 0);
  readonly baseSymbol = computed(() => currencySymbol(this.baseCurrency()));
  private readonly rateMap = computed(() =>
    Object.fromEntries((this.state()?.rates ?? []).map((r) => [r.code, r.rate])),
  );

  /** Loads once; later calls share it. A failure leaves rupees in place and the next call tries again. */
  load(): Promise<void> {
    if (this.state()) return Promise.resolve();
    this.loading ??= firstValueFrom(this.api.get())
      .then((dto) => this.state.set(dto))
      .catch(() => undefined)
      .finally(() => (this.loading = null));
    return this.loading;
  }

  /** After the settings screen saved. */
  set(dto: WorkspaceCurrenciesDto): void {
    this.state.set(dto);
  }

  symbol(currency?: string | null): string {
    return currencySymbol(currency || this.baseCurrency());
  }

  format(minor: number, currency?: string | null): string {
    return formatMoney(minor, currency || this.baseCurrency());
  }

  /** The amount in the base currency, or null when there is no saved rate for its currency. */
  toBase(minor: number, currency?: string | null): number | null {
    return convertMinor(
      minor,
      currency || this.baseCurrency(),
      this.baseCurrency(),
      this.baseCurrency(),
      this.rateMap(),
    );
  }

  convert(minor: number, from: string, to: string): number | null {
    return convertMinor(minor, from, to, this.baseCurrency(), this.rateMap());
  }
}
