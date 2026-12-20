import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  BankGuaranteeKind,
  BillingReportDto,
  BillingReportService,
} from '@autoreach/api/project-billing/bank-guarantee.service';
import { ArBanner, ArCard, ArStatTile } from '@autoreach/ui';
import { BG_KIND_TEXT, expiryTone } from './guarantees.logic';

function rupees(paise: number): string {
  if (!Number.isFinite(paise)) return '–';
  return '₹' + (paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

/** Project billing reports: billing status by order, retention due, and bank guarantees ending. */
@Component({
  selector: 'ar-billing-reports-page',
  imports: [ArTopbar, ArBanner, ArCard, ArStatTile, RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './billing-reports-page.html',
  styleUrl: './billing-ledger-pages.scss',
})
export class ArBillingReportsPage {
  private readonly api = inject(BillingReportService);

  protected readonly within = signal(60);
  protected readonly report = signal<BillingReportDto | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly rupees = rupees;
  protected readonly expiryTone = expiryTone;

  constructor() {
    void this.load();
  }

  protected kindText(k: BankGuaranteeKind): string {
    return BG_KIND_TEXT[k];
  }

  protected setWithin(value: string): void {
    this.within.set(Number(value));
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.report.set(await firstValueFrom(this.api.get(this.within())));
    } catch (e) {
      this.error.set(readApiError(e, 'The billing reports could not be loaded.'));
    }
  }
}
