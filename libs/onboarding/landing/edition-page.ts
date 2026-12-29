import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import { environment } from '@env/environment';

import { EDITIONS, PlanEdition, editionFromSlug } from '@autoreach/api/billing/plan-edition.enum';
import { EditionPlanDto, TenantSignupService } from '@autoreach/api/registration';
import { count, inr } from '@autoreach/core/util/format';
import { ArPublicFrame } from './public-frame';
import { salesChatUrl } from './sales-chat';

const UNLIMITED = 2_147_483_647;

/** How to reach sales from an edition with no plans: WhatsApp where a number is set, else email. */
export function editionContact(chat: string | null): { url: string; label: string } {
  return chat
    ? { url: chat, label: 'Talk to us on WhatsApp' }
    : { url: 'mailto:admin@mniassist.com', label: 'Email admin@mniassist.com' };
}

/** What each edition is for, in its customer's words. */
export const EDITION_PITCH: Record<
  Exclude<PlanEdition, PlanEdition.General>,
  { headline: string; points: string[] }
> = {
  [PlanEdition.WhatsAppApi]: {
    headline: 'Send WhatsApp messages from your own software, with nothing else to pay for.',
    points: [
      'The WhatsApp Business API with keys you create yourself',
      'Delivery and reply webhooks',
      'Message templates and a prepaid wallet',
      'No CRM seats you do not use',
    ],
  },
  [PlanEdition.Crm]: {
    headline: 'Every enquiry, quotation and follow-up in one place.',
    points: [
      'A shared WhatsApp inbox for your team',
      'Enquiries, pipeline and GST quotations',
      'Campaigns, automations and reports',
      'SMS, email and payment links',
    ],
  },
  [PlanEdition.Reseller]: {
    headline: 'Sell it under your own name.',
    points: [
      'Your own brand and domain',
      'Create and manage your customers’ workspaces',
      'Resell WhatsApp numbers',
      'Your wallet and your commission',
    ],
  },
  [PlanEdition.Distributor]: {
    headline: 'Quote, supply and service the machines you sell.',
    points: [
      'Quotations, price lists and sales orders',
      'Stock, purchasing and GST invoices',
      'Machines at customers, AMC renewals and spares re-orders',
      'Helpdesk and field service',
    ],
  },
  [PlanEdition.Oem]: {
    headline: 'Run your dealers and follow every machine you ship.',
    points: [
      'Dealer network and special prices',
      'Fault codes and machine QR stickers',
      'Machine health, service history and documents',
      'Live readings from machines, as an add-on',
    ],
  },
};

/**
 * The editions the product is sold as. `/editions` lists them; `/editions/:slug` shows one with its published plans, taken from the
 * platform's plan list so the price on the page is the price charged.
 */
@Component({
  selector: 'ar-edition-page',
  imports: [RouterLink, ArPublicFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-public-frame>
      <div class="ed">
        @if (edition(); as e) {
          <a class="ed__back" routerLink="/editions">← All editions</a>
          <h1 class="ed__title">{{ e.name }}</h1>
          <p class="ed__lead">{{ pitch()?.headline }}</p>
          <ul class="ed__points">
            @for (p of pitch()?.points ?? []; track p) {
              <li>{{ p }}</li>
            }
          </ul>

          @if (state() === 'loading') {
            <p class="ed__note">Loading the plans…</p>
          } @else if (plans().length === 0) {
            <p class="ed__note">
              This edition is not open for sign-up yet. Talk to us and we will set you up.
            </p>
            <a
              class="ed__cta"
              [href]="contact.url"
              [attr.target]="contact.url.startsWith('https:') ? '_blank' : null"
              rel="noopener"
            >
              {{ contact.label }}
            </a>
          } @else {
            <div class="ed__plans">
              @for (p of plans(); track p.name) {
                <article class="ed__plan">
                  <h2>{{ p.name }}</h2>
                  @if (p.description) {
                    <p class="ed__desc">{{ p.description }}</p>
                  }
                  <p class="ed__price">{{ money(p.monthlyFeeInPaise) }}<span>/month + GST</span></p>
                  <p class="ed__limits">
                    {{ limit(p.includedAgentSeats) }} members · {{ limit(p.channelLimit) }} numbers
                    · {{ limit(p.contactLimit) }} contacts
                  </p>
                  <ul>
                    @for (h of p.highlights; track h) {
                      <li>{{ h }}</li>
                    }
                  </ul>
                  <a class="ed__cta" [routerLink]="['/signup']" [queryParams]="{ edition: slug() }">
                    Start a 14-day trial
                  </a>
                </article>
              }
            </div>
          }
        } @else {
          <h1 class="ed__title">Choose how you want to use it</h1>
          <p class="ed__lead">
            One product, sold in the shape that fits you. Pick the one that matches what you do.
          </p>
          <div class="ed__grid">
            @for (e of all; track e.slug) {
              <a class="ed__card" [routerLink]="['/editions', e.slug]">
                <h2>{{ e.name }}</h2>
                <p>{{ e.tagline }}</p>
                <span>See plans →</span>
              </a>
            }
          </div>
        }
      </div>
    </ar-public-frame>
  `,
  styleUrl: './edition-page.scss',
})
export class ArEditionPage {
  private readonly api = inject(TenantSignupService);
  private readonly title = inject(Title);

  protected readonly contact = editionContact(salesChatUrl(environment.salesWhatsApp));

  protected readonly all = Object.values(EDITIONS);
  protected readonly slug = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('slug'))),
    { initialValue: inject(ActivatedRoute).snapshot.paramMap.get('slug') },
  );
  private readonly id = computed(() => editionFromSlug(this.slug()));
  protected readonly edition = computed(() => {
    const id = this.id();
    return id === null || id === PlanEdition.General ? null : EDITIONS[id];
  });
  protected readonly pitch = computed(() => {
    const id = this.id();
    return id === null || id === PlanEdition.General ? null : EDITION_PITCH[id];
  });

  protected readonly plans = signal<EditionPlanDto[]>([]);
  protected readonly state = signal<'loading' | 'ready'>('loading');

  constructor() {
    effect(() => {
      const e = this.edition();
      this.title.setTitle(e ? `${e.name} · MNI Assist` : 'Editions · MNI Assist');
      const id = this.id();
      this.plans.set([]);
      if (e === null || id === null) {
        this.state.set('ready');
        return;
      }
      this.state.set('loading');
      firstValueFrom(this.api.getEditionPlans(id))
        .then((plans) => this.plans.set(plans))
        .catch(() => this.plans.set([]))
        .finally(() => this.state.set('ready'));
    });
  }

  protected money(paise: number): string {
    return inr(paise);
  }

  protected limit(n: number): string {
    return n >= UNLIMITED ? 'Unlimited' : count(n);
  }
}
