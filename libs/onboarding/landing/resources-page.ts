import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ArPublicFrame } from './public-frame';

/** Scripts a team can use on its own calls, with or without MNI Assist. */
export const CALL_SCRIPTS: { when: string; lines: string[] }[] = [
  {
    when: 'A few days before the due date',
    lines: [
      'Good morning, this is [your name] from [company]. Am I speaking with [name], who handles our invoices?',
      'Invoice [number] for [amount] is due on [date]. I am calling to check that you have it and that nothing is holding it up.',
      'Is it scheduled for payment on that date?',
    ],
  },
  {
    when: 'Just overdue',
    lines: [
      'Invoice [number] for [amount] was due on [date], and we have not seen the payment yet.',
      'Is there a problem with the invoice or the goods that we should know about?',
      'By which date can you pay it? I will note that date and not call again before it.',
    ],
  },
  {
    when: 'A promised date has passed',
    lines: [
      'You mentioned invoice [number] would be paid by [promised date]. It has not reached us.',
      'Has something changed? If it has been paid, could you share the UTR or cheque number?',
      'If not, what date can I put down now, and can part of it be paid earlier?',
    ],
  },
  {
    when: 'They say it is disputed',
    lines: [
      'I understand. Please tell me what is wrong, so I can write it down exactly.',
      'I will pass this to [person], who will reply by [date].',
      'Is any part of the invoice undisputed, and can that part be paid now?',
    ],
  },
];

@Component({
  selector: 'ar-resources-page',
  imports: [RouterLink, ArPublicFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-public-frame>
      <article class="res">
        <header>
          <h1>Free AMC tracker and payment call scripts</h1>
          <p class="res__lead">
            For teams that install and service machines. Use them as they are; no sign-up needed.
          </p>
        </header>

        <section aria-labelledby="res-tracker">
          <h2 id="res-tracker">AMC renewal tracker</h2>
          <p>
            A sheet for Excel or Google Sheets with a row for each machine: warranty and AMC end
            dates, AMC value, the next action and the days left. Delete the two example rows, then
            copy the days-left formula down as you add machines.
          </p>
          <p>
            <a class="res__btn" href="downloads/amc-renewal-tracker.csv" download>
              Download the tracker (CSV)
            </a>
          </p>
          <p>
            If you move to MNI Assist later, record your machines first. The same sheet then loads
            their AMC values and end dates by serial number.
            <a routerLink="/solutions/amc-renewals">See how AMC renewals run</a>
          </p>
        </section>

        <section aria-labelledby="res-scripts">
          <h2 id="res-scripts">Payment follow-up call scripts</h2>
          <p>
            Call in working hours, make sure you have the right person, and do not discuss the
            amount with anyone else. Never threaten.
          </p>
          <div class="res__grid">
            @for (s of scripts; track s.when) {
              <div class="res__card">
                <h3>{{ s.when }}</h3>
                <ol>
                  @for (line of s.lines; track line) {
                    <li>{{ line }}</li>
                  }
                </ol>
              </div>
            }
          </div>
          <p>
            <a routerLink="/solutions/collection-calls">See how AI can make these calls</a>
          </p>
        </section>
      </article>
    </ar-public-frame>
  `,
  styles: `
    .res {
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
    h2 {
      margin-top: 40px;
    }
    h3 {
      font-size: var(--ar-fs-lg);
    }
    .res__lead {
      max-width: 60ch;
      font-size: var(--ar-fs-lg);
    }
    .res__btn {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 20px;
      border-radius: var(--ar-radius-card);
      background: var(--ar-primary);
      color: var(--ar-surface);
      font-weight: 600;
      text-decoration: none;
    }
    .res__grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 16px;
    }
    .res__card {
      padding: 4px 20px;
      border: 1px solid var(--ar-line);
      border-radius: var(--ar-radius-modal);
      background: var(--ar-surface);
    }
    ol {
      padding-left: 18px;
    }
    li {
      margin-bottom: 8px;
    }
  `,
})
export class ArResourcesPage {
  protected readonly scripts = CALL_SCRIPTS;
}
