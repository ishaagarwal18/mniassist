import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArIcon } from '@autoreach/ui';

@Component({
  selector: 'ar-landing-industries',
  imports: [RouterLink, ArIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="industry-grid">
      @for (industry of industries; track industry.slug) {
        <article class="industry-card">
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
          <h3>{{ industry.title }}</h3>
          <p>{{ industry.text }}</p>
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
      text: 'Track project enquiries, quotations and follow-ups alongside the equipment you install.',
    },
    {
      slug: 'oems',
      title: 'Machine OEMs',
      text: 'Manage installed machines, dealer enquiries and AMC renewal reminders.',
    },
    {
      slug: 'distributors',
      title: 'Distributors and dealers',
      text: 'Handle catalogue enquiries, repeat orders and payment follow-ups.',
    },
  ];
}
