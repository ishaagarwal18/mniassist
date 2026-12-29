import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArIcon } from '@autoreach/ui';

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
          <p>{{ industry.text }}</p>
          <ul class="flow" aria-hidden="true">
            @for (step of industry.steps; track step) {
              <li [style.animation-delay.s]="$index">{{ step }}</li>
            }
          </ul>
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
      steps: ['Project enquiry', 'Quotation', 'Follow-up'],
      title: 'System integrators',
      pain: 'Quotations go out, then nobody follows up.',
      text: 'Track project enquiries, quotations and follow-ups alongside the equipment you install.',
    },
    {
      slug: 'oems',
      steps: ['Machine installed', 'AMC date', 'Reminder'],
      title: 'Machine OEMs',
      pain: 'AMC and calibration dates live in spreadsheets.',
      text: 'Manage installed machines, dealer enquiries and AMC renewal reminders.',
    },
    {
      slug: 'distributors',
      steps: ['Catalogue enquiry', 'Order', 'Payment'],
      title: 'Distributors and dealers',
      pain: 'Overdue invoices need calls nobody has time to make.',
      text: 'Handle catalogue enquiries, repeat orders and payment follow-ups.',
    },
  ];
}
