import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ArPublicFrame } from './public-frame';

/**
 * What a buyer's IT or purchase team asks before signing. Every line is something the product or the
 * production setup does today; add a certification, a retention period or an uptime figure only once
 * it is true and can be shown.
 */
export const SECURITY_SECTIONS: { title: string; points: string[] }[] = [
  {
    title: 'Your workspace is kept apart',
    points: [
      'Each workspace’s data is separated in the application. Main records, such as contacts, quotations and invoices, are separated again by row-level security in the database.',
      'What each team member can see and do is set by roles and permissions.',
    ],
  },
  {
    title: 'Signing in',
    points: [
      'Anyone can turn on two-factor sign-in with an authenticator app, with recovery codes.',
      'An account locks for a time after repeated wrong passwords.',
      'Single sign-on is available on the Enterprise plan.',
    ],
  },
  {
    title: 'Where your data is',
    points: [
      'The application, database and files are hosted on Amazon Web Services in Mumbai, India.',
      'The database is backed up every night.',
      'Some features send data to services outside India, such as WhatsApp and the AI and speech providers. The privacy policy names them.',
    ],
  },
  {
    title: 'Connections and keys',
    points: [
      'The site and the API are served over HTTPS.',
      'WhatsApp and Instagram access tokens are kept in an encrypted secret store, apart from your ordinary data.',
      'API keys are stored only as hashes, and you can revoke them.',
    ],
  },
  {
    title: 'A record of what happened',
    points: ['Audit logs cannot be edited, and cannot be deleted for at least twelve months.'],
  },
  {
    title: 'Your customers’ rights',
    points: [
      'Consent and opt-outs are recorded against each contact.',
      'Access and erasure requests are logged and can be carried out from the product.',
    ],
  },
];

@Component({
  selector: 'ar-security-page',
  imports: [RouterLink, ArPublicFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-public-frame>
      <article class="sec">
        <header>
          <h1>Security and your data</h1>
          <p class="sec__lead">
            What MNI Assist does to protect your workspace and your customers’ details.
          </p>
        </header>

        <div class="sec__grid">
          @for (s of sections; track s.title) {
            <section>
              <h2>{{ s.title }}</h2>
              <ul>
                @for (p of s.points; track p) {
                  <li>{{ p }}</li>
                }
              </ul>
            </section>
          }
        </div>

        <h2>Report a problem</h2>
        <p>
          If you think you have found a security problem, email
          <a [href]="'mailto:' + email">{{ email }}</a> with what you found and how to reproduce it.
          Please do not include real customer data.
        </p>
        <p>
          <a routerLink="/privacy">Privacy policy</a> ·
          <a routerLink="/status">Service status</a>
        </p>
      </article>
    </ar-public-frame>
  `,
  styles: `
    .sec {
      max-width: 960px;
      margin: 0 auto;
      padding: 48px 20px 64px;
      color: var(--ar-ink-500);
      line-height: 1.6;
    }
    h1,
    h2 {
      color: var(--ar-ink-900);
      line-height: 1.15;
    }
    h1 {
      margin: 0 0 16px;
      font-size: clamp(30px, 5vw, 48px);
    }
    h2 {
      font-size: var(--ar-fs-lg);
    }
    .sec__lead {
      max-width: 60ch;
      font-size: var(--ar-fs-lg);
    }
    .sec__grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 16px;
      margin: 32px 0 40px;
    }
    .sec__grid section {
      padding: 4px 20px;
      border: 1px solid var(--ar-line);
      border-radius: var(--ar-radius-modal);
      background: var(--ar-surface);
    }
    ul {
      padding-left: 18px;
    }
    li {
      margin-bottom: 8px;
    }
  `,
})
export class ArSecurityPage {
  protected readonly sections = SECURITY_SECTIONS;
  protected readonly email = 'admin@mniassist.com';
}
