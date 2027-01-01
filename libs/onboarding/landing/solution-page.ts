import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { environment } from '@env/environment';

import { ArPublicFrame } from './public-frame';
import { salesChatUrl } from './sales-chat';
import { SOLUTION_PAGES, SolutionSlug } from './solution-content';

export type { SolutionSlug };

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

  constructor() {
    // The copy of the first screen that index.html showed while the app started.
    afterNextRender(() => document.getElementById('ar-first')?.remove());
  }
}
