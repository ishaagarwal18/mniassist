import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AssetSiteService } from '@autoreach/api/pipeline/asset-site.service';
import { ArChip } from '@autoreach/ui';
import { type SiteRow, toSiteRow } from './sites.logic';

/**
 * Customer 360, Machines tab: this account's plants with how healthy their machines are, each linking to its site page. Shows
 * nothing when the account has no sites or the user cannot see the asset twin.
 */
@Component({
  selector: 'ar-account-sites',
  imports: [RouterLink, ArChip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './account-sites.scss',
  template: `
    @if (rows().length) {
      <section class="as" aria-label="Plants and their machines' health">
        <header class="as__head">
          <h2 class="as__title">Plants</h2>
          <span class="as__muted"
            >{{ rows().length }} site{{ rows().length === 1 ? '' : 's' }}</span
          >
          <a class="as__link" routerLink="/installed-base/sites">All sites</a>
        </header>
        <table class="as__table">
          <thead>
            <tr>
              <th>Site</th>
              <th class="as__num">Machines</th>
              <th>Health</th>
            </tr>
          </thead>
          <tbody>
            @for (s of rows(); track s.id) {
              <tr>
                <td translate="no">
                  <a [routerLink]="['/installed-base/sites', s.id]">{{ s.name }}</a>
                  @if (s.city) {
                    <span class="as__muted"> · {{ s.city }}</span>
                  }
                </td>
                <td class="as__num">{{ s.machineCount }}</td>
                <td>
                  @if (s.averageHealth !== null) {
                    <ar-chip
                      [tone]="s.atRiskMachines ? 'bad' : s.averageHealth >= 80 ? 'good' : 'warn'"
                    >
                      {{ s.averageHealth }} average
                    </ar-chip>
                    @if (s.atRiskMachines) {
                      <span class="as__muted"> {{ s.atRiskMachines }} at risk</span>
                    }
                  } @else {
                    <span class="as__muted">Not scored yet</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </section>
    }
  `,
})
export class ArAccountSites {
  readonly accountId = input<string | null>(null);

  private readonly api = inject(AssetSiteService);
  protected readonly rows = signal<SiteRow[]>([]);

  constructor() {
    effect(() => {
      const accountId = this.accountId();
      this.rows.set([]);
      if (accountId) void this.load(accountId);
    });
  }

  private async load(accountId: string): Promise<void> {
    try {
      const page = await firstValueFrom(this.api.getList({ accountId, maxResultCount: 50 }));
      // The account may have changed while the call ran.
      if (this.accountId() === accountId) this.rows.set((page.items ?? []).map(toSiteRow));
    } catch {
      // A card that is only extra: no site, no plan or no permission means no card.
      this.rows.set([]);
    }
  }
}
