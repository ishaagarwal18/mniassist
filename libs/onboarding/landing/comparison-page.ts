import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { environment } from '@env/environment';

import { ArPublicFrame } from './public-frame';
import { salesChatUrl } from './sales-chat';

export type ComparisonSlug = 'crm' | 'whatsapp-api' | 'amc-spreadsheets';

interface Comparison {
  /** Short name, for the links between the comparisons. */
  name: string;
  headline: string;
  lead: string;
  other: string;
  rows: { job: string; other: string; ours: string }[];
  /** When the other choice is the better one. */
  enough: string;
  plan: string;
  more: { label: string; path: string };
}

/**
 * MNI Assist against a kind of tool, never a named product: we can't vouch for what a particular
 * competitor does today.
 */
export const COMPARISON_PAGES: Record<ComparisonSlug, Comparison> = {
  crm: {
    name: 'A generic CRM',
    headline: 'MNI Assist or a generic CRM?',
    lead: 'A general CRM is built around contacts and deals. If you install and service machines, much of the work starts after the deal is won.',
    other: 'With a generic CRM, typically',
    rows: [
      {
        job: 'WhatsApp',
        other: 'Connected through an add-on or a separate tool.',
        ours: 'A shared inbox your team answers from.',
      },
      {
        job: 'Installed machines',
        other: 'Custom fields or records that you design.',
        ours: 'Each machine with its customer, warranty and AMC dates.',
      },
      {
        job: 'AMC renewals',
        other: 'Reminders that you build and maintain.',
        ours: 'A renewal desk, WhatsApp reminders and a drafted renewal quotation for you to review.',
      },
      {
        job: 'Service',
        other: 'A separate helpdesk or field service product.',
        ours: 'Visits and service tickets stay with the machine.',
      },
    ],
    enough:
      'If you sell without installing or servicing anything, and do not work on WhatsApp, a general CRM may be all you need.',
    plan: 'The installed base, renewal desk and field service are in Pro (₹9,999 a month, excluding GST) and above.',
    more: { label: 'See how AMC renewals run', path: '/solutions/amc-renewals' },
  },
  'whatsapp-api': {
    name: 'A WhatsApp API provider',
    headline: 'MNI Assist or a WhatsApp API provider?',
    lead: 'An API provider gets your messages out. Quoting, renewing and collecting are the work around those messages.',
    other: 'With a WhatsApp API provider, typically',
    rows: [
      {
        job: 'Sending messages',
        other: 'Templates, broadcasts and an API.',
        ours: 'The same, with the replies in a shared inbox.',
      },
      {
        job: 'Enquiries and quotations',
        other: 'Kept in another system.',
        ours: 'A pipeline and GST quotations, sent from the chat’s own number.',
      },
      {
        job: 'AMC renewals',
        other: 'You work out who is due and upload the list.',
        ours: 'The renewal desk lists what is ending and the reminder goes from there.',
      },
      {
        job: 'Overdue payments',
        other: 'A message to a list you prepare.',
        ours: 'Reminders from your invoices, held while a promised date stands.',
      },
    ],
    enough:
      'If your own software does the work and you only need it to send messages, an API is enough. Our WhatsApp API edition does just that.',
    plan: 'Quotations, renewals and collections are in Pro (₹9,999 a month, excluding GST) and above.',
    more: { label: 'See the WhatsApp API edition', path: '/editions/whatsapp-api' },
  },
  'amc-spreadsheets': {
    name: 'Spreadsheets for AMC',
    headline: 'MNI Assist or a spreadsheet for your AMCs?',
    lead: 'A spreadsheet holds the dates well. It does not tell anyone when one is near, or do anything about it.',
    other: 'With a spreadsheet',
    rows: [
      {
        job: 'What is ending',
        other: 'Someone has to remember to filter the sheet.',
        ours: 'The renewal desk lists the contracts coming due.',
      },
      {
        job: 'Reminding the customer',
        other: 'Typed and sent one at a time.',
        ours: 'A WhatsApp reminder or an AI voice call.',
      },
      {
        job: 'The renewal quotation',
        other: 'Made again by hand.',
        ours: 'Drafted from last term’s price and your uplift, for you to review.',
      },
      {
        job: 'Service history',
        other: 'In another sheet, or in someone’s memory.',
        ours: 'Visits and tickets stay with the machine.',
      },
      {
        job: 'Moving over',
        other: 'Nothing to move.',
        ours: 'Contacts import from a CSV. You record each machine, then AMC values and end dates load from a CSV by serial number.',
      },
    ],
    enough:
      'With a handful of machines and one person who knows every customer, a spreadsheet can be enough.',
    plan: 'The installed base, renewal desk and AI voice agents are in Pro (₹9,999 a month, excluding GST) and above.',
    more: { label: 'See how AMC renewals run', path: '/solutions/amc-renewals' },
  },
};

@Component({
  selector: 'ar-comparison-page',
  imports: [RouterLink, ArPublicFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-public-frame>
      @if (page(); as p) {
        <article class="cmp">
          <header>
            <h1>{{ p.headline }}</h1>
            <p class="cmp__lead">{{ p.lead }}</p>
            <div class="cmp__actions">
              <a class="cmp__btn cmp__btn--primary" routerLink="/signup">
                Start a 14-day free trial
              </a>
              @if (salesChat; as chat) {
                <a class="cmp__btn" [href]="chat" target="_blank" rel="noopener">
                  Talk to us on WhatsApp
                </a>
              }
              @if (demoForm; as code) {
                <a class="cmp__btn" [routerLink]="['/f', code]">Book a demo</a>
              }
            </div>
          </header>

          <table>
            <thead>
              <tr>
                <th scope="col">The job</th>
                <th scope="col">{{ p.other }}</th>
                <th scope="col">In MNI Assist</th>
              </tr>
            </thead>
            <tbody>
              @for (r of p.rows; track r.job) {
                <tr>
                  <th scope="row">{{ r.job }}</th>
                  <td [attr.data-label]="p.other">{{ r.other }}</td>
                  <td data-label="In MNI Assist">{{ r.ours }}</td>
                </tr>
              }
            </tbody>
          </table>

          <section aria-labelledby="cmp-enough">
            <h2 id="cmp-enough">When the other choice is enough</h2>
            <p>{{ p.enough }}</p>
          </section>

          <p>
            {{ p.plan }}
            <a [routerLink]="p.more.path">{{ p.more.label }}</a>
          </p>

          <nav aria-label="Other comparisons">
            <strong>Also compare:</strong>
            @for (o of others(); track o.slug) {
              <a [routerLink]="['/compare', o.slug]">{{ o.name }}</a>
            }
          </nav>
        </article>
      }
    </ar-public-frame>
  `,
  styles: `
    .cmp {
      max-width: 960px;
      margin: 0 auto;
      padding: 48px 20px 64px;
      color: var(--ar-ink-500);
      line-height: 1.6;
    }
    h1,
    h2,
    th {
      color: var(--ar-ink-900);
      line-height: 1.15;
    }
    h1 {
      margin: 0 0 16px;
      font-size: clamp(30px, 5vw, 48px);
    }
    .cmp__lead {
      max-width: 60ch;
      font-size: var(--ar-fs-lg);
    }
    .cmp__actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin: 24px 0 40px;
    }
    .cmp__btn {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 20px;
      border: 1px solid var(--ar-line-strong);
      border-radius: var(--ar-radius-card);
      color: var(--ar-ink-900);
      font-weight: 600;
      text-decoration: none;
    }
    .cmp__btn--primary {
      border-color: var(--ar-primary);
      background: var(--ar-primary);
      color: var(--ar-surface);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      background: var(--ar-surface);
    }
    th,
    td {
      padding: 14px 16px;
      border: 1px solid var(--ar-line);
      text-align: left;
      vertical-align: top;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
    }
    /* On a phone each job becomes its own block, so three columns never squeeze. */
    @media (max-width: 640px) /* style-tokens: allow */ {
      thead {
        display: none;
      }
      table,
      tbody,
      tr,
      th,
      td {
        display: block;
      }
      tr {
        margin-bottom: 16px;
      }
      td::before {
        content: attr(data-label);
        display: block;
        font-weight: 600;
        font-size: var(--ar-fs-sm);
      }
    }
  `,
})
export class ArComparisonPage {
  private readonly data = toSignal(inject(ActivatedRoute).data);
  private readonly slug = computed(() => this.data()?.['comparison'] as ComparisonSlug);
  protected readonly page = computed(() => COMPARISON_PAGES[this.slug()]);
  protected readonly others = computed(() =>
    (Object.keys(COMPARISON_PAGES) as ComparisonSlug[])
      .filter((slug) => slug !== this.slug())
      .map((slug) => ({ slug, name: COMPARISON_PAGES[slug].name })),
  );
  protected readonly salesChat = salesChatUrl(environment.salesWhatsApp);
  protected readonly demoForm = environment.demoFormCode.trim() || null;
}
