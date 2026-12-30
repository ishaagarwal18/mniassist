import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '@env/environment';

import { ArPublicFrame } from './public-frame';
import { salesChatUrl } from './sales-chat';

/** Where an AMC ad or search lands. Every step is what the Renewal Desk does today. */
@Component({
  selector: 'ar-amc-renewals-page',
  imports: [RouterLink, ArPublicFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-public-frame>
      <article class="amc">
        <header>
          <h1>Never miss an AMC renewal.</h1>
          <p class="amc__lead">
            For companies that install and service machines: keep every unit’s warranty and AMC date
            in one place, remind the customer on WhatsApp, and have the renewal quotation drafted
            when they ask for it.
          </p>
          <div class="amc__actions">
            <a class="amc__btn amc__btn--primary" routerLink="/signup">Start a 14-day free trial</a>
            @if (salesChat; as chat) {
              <a class="amc__btn" [href]="chat" target="_blank" rel="noopener">
                Talk to us on WhatsApp
              </a>
            }
            @if (demoForm; as code) {
              <a class="amc__btn" [routerLink]="['/f', code]">Book a demo</a>
            }
          </div>
        </header>

        <section aria-labelledby="amc-how">
          <h2 id="amc-how">How a renewal runs</h2>
          <ol class="amc__steps">
            @for (s of steps; track s.title) {
              <li>
                <h3>{{ s.title }}</h3>
                <p>{{ s.text }}</p>
              </li>
            }
          </ol>
        </section>

        <p class="amc__plan">
          The installed base, renewal desk, field service and AI voice agents are in Pro (₹9,999 a
          month, excluding GST) and above.
          <a routerLink="/industries">See how it fits your business</a>
        </p>
      </article>
    </ar-public-frame>
  `,
  styles: `
    .amc {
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
    .amc__lead {
      max-width: 60ch;
      font-size: var(--ar-fs-lg);
    }
    .amc__actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin: 24px 0 40px;
    }
    .amc__btn {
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
    .amc__btn--primary {
      border-color: var(--ar-primary);
      background: var(--ar-primary);
      color: var(--ar-surface);
    }
    .amc__steps {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 16px;
      padding: 0;
      list-style-position: inside;
    }
    .amc__steps li {
      padding: 20px;
      border: 1px solid var(--ar-line);
      border-radius: var(--ar-radius-modal);
      background: var(--ar-surface);
    }
    .amc__steps h3 {
      margin-top: 8px;
    }
    .amc__steps p {
      margin: 0;
    }
  `,
})
export class ArAmcRenewalsPage {
  protected readonly salesChat = salesChatUrl(environment.salesWhatsApp);
  protected readonly demoForm = environment.demoFormCode.trim() || null;
  protected readonly steps = [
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
  ];
}
