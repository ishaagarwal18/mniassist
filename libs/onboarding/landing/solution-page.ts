import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { environment } from '@env/environment';

import { ArPublicFrame } from './public-frame';
import { salesChatUrl } from './sales-chat';

export type SolutionSlug = 'amc-renewals' | 'whatsapp-quotations' | 'collection-calls';

interface Solution {
  headline: string;
  lead: string;
  stepsTitle: string;
  steps: { title: string; text: string }[];
  plan: string;
  more: { label: string; path: string };
}

export const SOLUTION_PAGES: Record<SolutionSlug, Solution> = {
  'amc-renewals': {
    headline: 'Never miss an AMC renewal.',
    lead: 'For companies that install and service machines: keep every unit’s warranty and AMC date in one place, remind the customer on WhatsApp, and have the renewal quotation drafted when they ask for it.',
    stepsTitle: 'How a renewal runs',
    steps: [
      {
        title: 'Record what is installed',
        text: 'Each machine at a customer, with its warranty and AMC end dates.',
      },
      {
        title: 'See what is ending',
        text: 'The renewal desk lists the contracts coming due, so renewals are a list, not a memory.',
      },
      {
        title: 'Remind on WhatsApp or by call',
        text: 'Send an AMC reminder, or let an AI voice agent call and say which contract is ending and when.',
      },
      {
        title: 'Quote when they ask',
        text: 'A tap on “Send quotation” drafts it from last term’s price and your uplift. You review it before it goes out.',
      },
      {
        title: 'Extend and service',
        text: 'A won quotation extends the AMC. Visits and service tickets stay with the machine.',
      },
    ],
    plan: 'The installed base, renewal desk, field service and AI voice agents are in Pro (₹9,999 a month, excluding GST) and above.',
    more: { label: 'See how it fits your business', path: '/industries' },
  },
  'whatsapp-quotations': {
    headline: 'Send quotations on WhatsApp.',
    lead: 'For companies that sell industrial equipment: turn an enquiry into a GST quotation, send the PDF on WhatsApp, and see which quotations are due a follow-up.',
    stepsTitle: 'How a quotation runs',
    steps: [
      {
        title: 'Keep the enquiry',
        text: 'Each enquiry sits on one pipeline with an owner, so none waits in someone’s phone.',
      },
      {
        title: 'Draft the quotation',
        text: 'Priced from your price lists, with GST. From a photo, PDF or spreadsheet the customer sent, AI can draft it for you to check.',
      },
      {
        title: 'Send it on WhatsApp',
        text: 'Within 24 hours of the customer’s last message the PDF goes into the chat. After that it goes with an approved template.',
      },
      {
        title: 'Get it signed',
        text: 'Send the customer a link to read and sign. Signing accepts the quotation and marks it won.',
      },
      {
        title: 'Follow up',
        text: 'The quotations list shows which follow-ups are due, starting two days after you issue. Mark one done and the next date is set.',
      },
    ],
    plan: 'Enquiries, quotations and AI drafting are in Pro (₹9,999 a month, excluding GST) and above, and in the CRM edition.',
    more: { label: 'See the CRM edition', path: '/editions/crm' },
  },
  'collection-calls': {
    headline: 'Let AI make the payment follow-up calls.',
    lead: 'For companies chasing overdue invoices: an AI voice agent calls the customer, says what is overdue, asks when they can pay and sends a payment link on WhatsApp if they want one.',
    stepsTitle: 'How a collection call runs',
    steps: [
      {
        title: 'Bring in your invoices',
        text: 'Sync them from Tally, Zoho Books or SAP Business One, or raise them in MNI Assist.',
      },
      {
        title: 'Set the limits',
        text: 'Choose calls a day, the gap between calls and attempts for each invoice. Calls go out only from 9 am to 9 pm India time.',
      },
      {
        title: 'The AI calls',
        text: 'It says it is an AI, then gives the overdue total and the oldest invoice. It never asks for card or bank details.',
      },
      {
        title: 'Send the link',
        text: 'If the customer wants to pay now, they get a WhatsApp payment link, sent only after they agree.',
      },
      {
        title: 'Act on the answer',
        text: 'A promised date, a dispute or “I have already paid” is recorded, and reminders wait while it stands.',
      },
    ],
    plan: 'AI voice agents and payment collections are in Pro (₹9,999 a month, excluding GST) and above.',
    more: { label: 'See how distributors use it', path: '/industries/distributors' },
  },
};

/** Where an ad or search for one job lands. Every step is what the product does today. */
@Component({
  selector: 'ar-solution-page',
  imports: [RouterLink, ArPublicFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-public-frame>
      @if (page(); as p) {
        <article class="sol">
          <header>
            <h1>{{ p.headline }}</h1>
            <p class="sol__lead">{{ p.lead }}</p>
            <div class="sol__actions">
              <a class="sol__btn sol__btn--primary" routerLink="/signup">
                Start a 14-day free trial
              </a>
              @if (salesChat; as chat) {
                <a class="sol__btn" [href]="chat" target="_blank" rel="noopener">
                  Talk to us on WhatsApp
                </a>
              }
              @if (demoForm; as code) {
                <a class="sol__btn" [routerLink]="['/f', code]">Book a demo</a>
              }
            </div>
          </header>

          <section aria-labelledby="sol-how">
            <h2 id="sol-how">{{ p.stepsTitle }}</h2>
            <ol class="sol__steps">
              @for (s of p.steps; track s.title) {
                <li>
                  <h3>{{ s.title }}</h3>
                  <p>{{ s.text }}</p>
                </li>
              }
            </ol>
          </section>

          <p class="sol__plan">
            {{ p.plan }}
            <a [routerLink]="p.more.path">{{ p.more.label }}</a>
          </p>
        </article>
      }
    </ar-public-frame>
  `,
  styles: `
    .sol {
      max-width: 960px;
      margin: 0 auto;
      padding: 48px 20px 64px;
      color: var(--ar-ink-500);
      line-height: 1.6;
    }
    h1,
    h2,
    h3 {
      color: var(--ar-ink-900);
      line-height: 1.15;
    }
    h1 {
      margin: 0 0 16px;
      font-size: clamp(30px, 5vw, 48px);
    }
    h3 {
      margin: 0 0 6px;
      font-size: var(--ar-fs-lg);
    }
    .sol__lead {
      max-width: 60ch;
      font-size: var(--ar-fs-lg);
    }
    .sol__actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin: 24px 0 40px;
    }
    .sol__btn {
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
    .sol__btn--primary {
      border-color: var(--ar-primary);
      background: var(--ar-primary);
      color: var(--ar-surface);
    }
    .sol__steps {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 16px;
      padding: 0;
      list-style-position: inside;
    }
    .sol__steps li {
      padding: 20px;
      border: 1px solid var(--ar-line);
      border-radius: var(--ar-radius-modal);
      background: var(--ar-surface);
    }
    .sol__steps h3 {
      margin-top: 8px;
    }
    .sol__steps p {
      margin: 0;
    }
  `,
})
export class ArSolutionPage {
  private readonly data = toSignal(inject(ActivatedRoute).data);
  protected readonly page = computed(
    () => SOLUTION_PAGES[this.data()?.['solution'] as SolutionSlug],
  );
  protected readonly salesChat = salesChatUrl(environment.salesWhatsApp);
  protected readonly demoForm = environment.demoFormCode.trim() || null;
}
