import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArIcon } from '@autoreach/ui/icon';

@Component({
  selector: 'ar-landing-industries',
  imports: [RouterLink, ArIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="industry-grid">
      @for (industry of industries; track industry.slug; let n = $index) {
        <article class="industry-card" [style.--n]="n">
          <span class="industry-card__icon" aria-hidden="true">
            @switch (industry.slug) {
              @case ('system-integrators') {
                <ar-icon name="link" [size]="20" />
              }
              @case ('oems') {
                <ar-icon name="machine" [size]="20" />
              }
              @case ('distributors') {
                <ar-icon name="quotation" [size]="20" />
              }
            }
          </span>
          <h3>
            <span class="industry-card__name">{{ industry.title }}</span>
            {{ industry.pain }}
          </h3>
          <a [routerLink]="['/industries', industry.slug]">Explore {{ industry.title }} →</a>
        </article>
      }
    </div>
  `,
  styleUrl: './landing-industries.scss',
})
export class ArLandingIndustries {
  protected readonly industries = [
    {
      slug: 'system-integrators',
      title: 'System integrators',
      pain: 'Quotations go out, then nobody follows up.',
    },
    {
      slug: 'oems',
      title: 'Machine OEMs',
      pain: 'AMC and calibration dates live in spreadsheets.',
    },
    {
      slug: 'distributors',
      title: 'Distributors and dealers',
      pain: 'Overdue invoices need calls nobody has time to make.',
    },
  ];
}
