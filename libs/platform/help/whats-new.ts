import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ArTopbar } from '@autoreach/layout/topbar';

export interface Release {
  /** yyyy-MM-dd */
  date: string;
  title: string;
  items: { text: string; route?: string }[];
}

/** Newest first. Add a release at the top when it ships; say what a customer can now do, not how it was built. */
export const RELEASES: Release[] = [
  {
    date: '2026-12-12',
    title: 'See where your money goes, set a monthly budget, and scan cards for free',
    items: [
      {
        text: 'Costs: see what you were charged for WhatsApp messages, compared with the period before, how many messages cost nothing, and how many days your wallet will last.',
        route: '/billing/costs',
      },
      {
        text: 'Set a monthly message budget. You get a warning at 80% and campaigns pause when it is reached, so a big list never goes past what you chose. Replies, one-time codes and reminders you already set up are never held back.',
        route: '/billing/costs',
      },
      {
        text: 'Ways to spend less: yearly billing saves two months, a smaller plan is suggested when your use fits it, and you are warned before you reach a limit.',
        route: '/billing/costs',
      },
      {
        text: 'Campaign check: before you send, see how many people have had several campaigns without reading the last one, and what messaging them would cost.',
        route: '/campaigns',
      },
      {
        text: 'Scan a visiting card for free, right on your phone or computer. The photo is not uploaded. Check what was read, correct it or pick the right line from the card, then add it to the contact.',
        route: '/contacts/new',
      },
      {
        text: 'See how much of the AI features you use each month, by feature, on the Costs page.',
        route: '/billing/costs',
      },
      {
        text: 'Resellers: commission is now credited automatically when a client pays an invoice, and you can move it into your wallet.',
        route: '/resellers',
      },
    ],
  },
  {
    date: '2026-12-10',
    title: 'Live readings from your machines',
    items: [
      {
        text: 'Live tab on each machine (optional add-on): see temperatures, pressures, run hours and other readings from a machine at your customer’s site, with charts for the last day, week or month.',
        route: '/installed-base',
      },
      {
        text: 'Set your own warning and critical limits for each reading. When a reading goes past its critical limit, it shows on the machine’s timeline and lowers its health score, and it can open one breakdown ticket for you.',
      },
      {
        text: 'A small program that runs at the customer’s site collects the readings from their equipment. It only reads, it never changes anything on the machine, and it keeps readings safe if the internet goes down.',
      },
    ],
  },
  {
    date: '2026-12-09',
    title: 'Machine health, plant sites and documents',
    items: [
      {
        text: 'Plant sites: group each customer’s machines by plant, area, line and cell. Your existing site names are suggested for you, and nothing is created until you confirm.',
        route: '/installed-base/sites',
      },
      {
        text: 'Every machine now has a health score with the reasons behind it, such as an open breakdown, overdue service or no warranty or AMC, and what to do next.',
        route: '/installed-base',
      },
      {
        text: 'A timeline for each machine: tickets, visits, parts changed, renewals, documents and sticker scans in one place. You can add a note when something is changed on site.',
      },
      {
        text: 'Keep manuals, drawings and reports with each machine. Newer versions are kept next to the older ones.',
      },
      {
        text: 'One-page plant summary you can share as a PDF, and a plants card on each customer’s page.',
      },
      {
        text: 'Field view: engineers can open a machine on their phone and see its health, history and documents.',
      },
      {
        text: 'Optional for your customers: on their re-order page they can see, in plain words, how their machines are doing, when the warranty or AMC ends and when service is due.',
      },
    ],
  },
  {
    date: '2026-12-06',
    title: 'Customer portal for API customers and safer sending',
    items: [
      {
        text: 'API customers get their own portal to see invoices, set up webhooks and top up their wallet themselves.',
        route: '/api-portal',
      },
      {
        text: 'Messages are no longer sent twice if a request is repeated by mistake.',
      },
      {
        text: 'Numbers that also use the WhatsApp Business app on a phone keep working alongside AutoReach.',
      },
      {
        text: 'Message templates can use named fields, so they are easier to read and fill in.',
      },
      {
        text: 'Your team gets an email alert when something needs attention, so problems are not missed.',
      },
    ],
  },
  {
    date: '2026-12-05',
    title: 'Easier move of your WhatsApp number and templates',
    items: [
      {
        text: 'A guided migration to bring your existing WhatsApp number over, which keeps its two-step PIN safely stored.',
      },
      {
        text: 'After a migration you can see every template on your WhatsApp account and what happened to each one.',
      },
      {
        text: 'Import templates you exported from your old provider and submit them for approval.',
      },
      {
        text: 'Authentication (one-time code) templates with a copy-code button are supported.',
      },
      {
        text: 'After you sign in, you go straight to the page you were heading for instead of the home page.',
      },
    ],
  },
  {
    date: '2026-12-02',
    title: 'Plans, annual billing and clearer limits',
    items: [
      {
        text: 'Choose and change your plan from Billing. For an annual plan you see a quote before you pay.',
        route: '/billing',
      },
      {
        text: 'Your plan’s limits, such as the number of users, tasks and channels, are shown clearly, and you are told when you reach one.',
      },
      {
        text: 'Tasks and meetings now notify the right people, and everyone sees what they should.',
      },
    ],
  },
  {
    date: '2026-12-01',
    title: 'Pay with PayU and connect your ad accounts',
    items: [
      {
        text: 'Pay your subscription and collect payments from your customers through PayU, besides your existing options.',
        route: '/billing',
      },
      {
        text: 'Connecting your Facebook Page or Ad Account for lead ads is smoother: the page stays open so you can pick the account.',
      },
    ],
  },
  {
    date: '2026-11-29',
    title: 'More security and backups, and better language support',
    items: [
      {
        text: 'Allow sign-in only from your office addresses (IP allow-list), if you want that extra protection.',
      },
      {
        text: 'Backups are kept for a set period, so you can go back to an earlier copy.',
      },
      {
        text: 'Password reset and email confirmation emails arrive faster.',
      },
      {
        text: 'More of the app now appears in Hindi, Marathi and Gujarati.',
      },
      {
        text: 'Text messages (SMS) go to Indian mobile numbers only.',
      },
    ],
  },
  {
    date: '2026-11-16',
    title: 'Company sign-in, conversation status and smaller conveniences',
    items: [
      {
        text: 'Sign in with your company account (single sign-on) once your administrator has set it up.',
      },
      {
        text: 'Give each conversation a status and priority, and filter the inbox by them.',
        route: '/inbox',
      },
      {
        text: 'Email a contact straight from the app, and see the history of your contact exports.',
      },
      {
        text: 'The notification bell updates by itself, without reloading the page.',
        route: '/notifications',
      },
      {
        text: 'Add contacts you already have to an AI call batch.',
        route: '/calls/ai-batches',
      },
      { text: 'Bank guarantees can be edited after they are recorded.' },
    ],
  },
  {
    date: '2026-11-14',
    title: 'GST e-invoices, e-way bills and input credit',
    items: [
      {
        text: 'Raise the e-invoice (IRN and QR code) and e-way bill for an invoice from the app, through your GST portal connection.',
        route: '/finance/gst-compliance',
      },
      {
        text: 'GSTR-3B: import your GSTR-2B, match it to supplier bills and see the input credit you can claim.',
        route: '/finance/gst-compliance',
      },
      {
        text: 'Clearer menu icons, and meeting times shown on the meetings list.',
        route: '/meetings',
      },
    ],
  },
  {
    date: '2026-11-10',
    title: 'Your own pick lists, and only your real data',
    items: [
      {
        text: 'Pick lists: choose the options your drop-downs offer, such as industries, units and GST rates.',
        route: '/settings/pick-lists',
      },
      { text: 'Sample and demo figures are gone: every screen shows your own records.' },
      {
        text: 'When your session runs out you are taken to sign in, instead of a page that stops working.',
      },
    ],
  },
  {
    date: '2026-11-09',
    title: 'Milestone billing, retention and favourites',
    items: [
      {
        text: 'Bill a project in milestones, with advance and retention, and see what is due.',
        route: '/billing/due',
      },
      {
        text: 'Record acceptance tests and customer sign-off, and release retention against a bank guarantee, with daily reminders.',
        route: '/billing/reports',
      },
      { text: '★ Favourites: pin the pages you use most to the top of the menu.' },
      {
        text: 'Import large contact lists (20,000 and more) in the background, with a progress bar.',
        route: '/contacts',
      },
    ],
  },
  {
    date: '2026-11-08',
    title: 'Projects, OEM special prices, fault codes and the obsolescence radar',
    items: [
      {
        text: 'Projects: follow a plant or line from first news to the order, with competitor brands, key dates and one bid per project in the forecast.',
        route: '/projects',
      },
      {
        text: 'OEM deal registrations and special prices, used on quotations, with claims to recover the price support.',
        route: '/oem/spa',
      },
      {
        text: 'Fault-code library and machine QR stickers: a customer scans the machine and the breakdown ticket arrives with it already identified.',
        route: '/documents/fault-codes',
      },
      {
        text: 'Breakdown tickets escalate on their own when nobody acts on them.',
        route: '/helpdesk',
      },
      {
        text: 'Obsolescence radar: see which installed parts are being phased out, and tell the customers who have them by WhatsApp or email.',
        route: '/obsolescence',
      },
    ],
  },
  {
    date: '2026-11-07',
    title: 'Quote from a file',
    items: [
      {
        text: 'Quote from a BOQ or enquiry file: lines are matched to your parts, including other brands’ part numbers and technical ratings.',
        route: '/quotations/import',
      },
      {
        text: 'Cross-references: map other brands’ part numbers to yours; corrections made in review are remembered.',
        route: '/quotations/cross-references',
      },
      {
        text: 'Every issued quotation is kept as a revision, and any two revisions can be compared.',
        route: '/quotations',
      },
    ],
  },
  {
    date: '2026-11-04',
    title: 'Customer 360, Vendor 360 and full-page sales forms',
    items: [
      {
        text: 'Customer 360: one page for an account and its contacts, orders, invoices and activity.',
        route: '/contacts/360',
      },
      {
        text: 'Vendor 360: one supplier’s orders, receipts, bills, quality and MSME payment dues.',
        route: '/purchasing/vendor-360',
      },
      {
        text: 'New pages for sales orders, delivery challans, invoices, purchase orders, goods receipts and supplier bills.',
        route: '/sales/challans',
      },
      { text: 'Accounts hold GST numbers and several shipping addresses.' },
      { text: 'A grouped menu with breadcrumbs, so you always know where you are.' },
    ],
  },
  {
    date: '2026-10-31',
    title: 'Playbooks, a website call button and an impact report',
    items: [
      {
        text: 'AI impact report: calls, goals met, meetings, leads, AI cost and the staff time saved, as PDF or CSV.',
        route: '/calls/ai-impact',
      },
      {
        text: 'Playbooks: tested agents for lead qualification, support, booking, reminders and collections, ready to apply in the agent builder.',
      },
      {
        text: 'Website call button: visitors talk to your AI agent from your own website.',
        route: '/calls/web-widget',
      },
      {
        text: 'Google Calendar: agents that book in your name skip the times you are busy in Google.',
        route: '/settings/profile',
      },
    ],
  },
  {
    date: '2026-10-29',
    title: 'Agents that use your other systems, and compliance on every AI call',
    items: [
      {
        text: 'Freshdesk, Zendesk and Shopify: agents look up and raise tickets, and tell callers about their store orders.',
        route: '/settings/integrations',
      },
      {
        text: 'Balances, orders, service contracts and payment links from your accounts system, told only to the caller about their own account.',
      },
      {
        text: 'Custom functions: let an agent call your own system over HTTPS, with changes confirmed by the caller first.',
        route: '/calls/ai-agents',
      },
      {
        text: 'Every AI call says it is recorded, honours "don’t call me again" straight away, and masks card, Aadhaar and PAN numbers in transcripts.',
        route: '/compliance',
      },
    ],
  },
  {
    date: '2026-10-28',
    title: 'Phone lines, SIP, voices and cost per call',
    items: [
      {
        text: 'AI agents answer and place calls on your Exotel phone line and your own SIP trunk, and leave a voicemail when nobody answers.',
      },
      { text: 'Several numbers per phone line; platform administrators can rent new ones.' },
      {
        text: 'Ten voices, a lower-cost model choice, a speech engine with Indian-language providers, and a switch to the other engine if one fails.',
      },
      {
        text: 'Speech tuning: patience, interruptions, speaking speed, noise reduction, words to recognise and pronunciations.',
      },
      {
        text: 'Each AI call shows how quickly the agent replied and what the call cost.',
        route: '/calls',
      },
    ],
  },
  {
    date: '2026-10-27',
    title: 'AI agents that act, call out and hand over',
    items: [
      {
        text: 'Agents book meetings, save CRM details, raise tickets and send WhatsApp follow-ups, each read back and confirmed by the caller.',
      },
      {
        text: 'AI call batches: your agent calls a list of people, within calling hours, retrying those who don’t pick up.',
        route: '/calls/ai-batches',
      },
      {
        text: 'After every call: a summary, sentiment, whether the goal was met, and the fields you ask for.',
      },
      {
        text: 'Test calls from the browser, version history, publishing, templates, flow agents and shared agents across numbers.',
        route: '/calls/ai-agents',
      },
      {
        text: 'Agents hand a call to a person when needed, and automations can start or react to AI calls.',
        route: '/automations',
      },
    ],
  },
  {
    date: '2026-10-25',
    title: 'Voice agent setup, templates and version history',
    items: [
      { text: 'Set up a voice agent step by step, from a ready-made template.' },
      {
        text: 'Every change to an agent is saved as a version, so you can look back and roll back to an earlier one.',
      },
      { text: 'A user manual is now available in the app.' },
    ],
  },
  {
    date: '2026-10-20',
    title: 'Phone menus (IVR) and call routing',
    items: [
      {
        text: 'Build a phone menu that routes callers level by level, on WhatsApp calls and on your phone line.',
      },
      { text: 'Clearer call audio, with the volume fixed on calls that were too quiet.' },
      { text: 'Gujarati joins English, Hindi and Marathi as an app language.' },
    ],
  },
  {
    date: '2026-10-18',
    title: 'Sign in with your phone number and a menu search',
    items: [
      { text: 'Sign in with your mobile number as well as your email.' },
      {
        text: 'Search the menu to find any page quickly, and jump from a contact or account to its Customer 360.',
      },
      { text: 'After you change your password you are asked to sign in again, for safety.' },
      { text: 'Language text across the whole app was reviewed and corrected.' },
    ],
  },
  {
    date: '2026-10-16',
    title: 'Clearer WhatsApp consent and numbers',
    items: [
      {
        text: 'See each contact’s WhatsApp consent clearly, including when they have asked to stop all messages.',
      },
      {
        text: 'When you import contacts for marketing, the proof of their consent is recorded with the import.',
      },
      {
        text: 'Choose which WhatsApp number a template belongs to, and see in plain words why a registration is still pending.',
      },
      {
        text: 'Set up WhatsApp voice calling and your Exotel phone account from the voice screens.',
      },
    ],
  },
  {
    date: '2026-10-15',
    title: 'Connect WhatsApp in fewer steps',
    items: [
      {
        text: 'Connecting a WhatsApp number is simpler: sign in with Facebook, then confirm your PIN.',
      },
      {
        text: 'Already have a WhatsApp Business account? Connect it securely with a short form.',
      },
      {
        text: 'If the connection can’t continue, the screen now tells you why instead of just closing.',
      },
    ],
  },
  {
    date: '2026-10-14',
    title: 'Safer access and one-click template submission',
    items: [
      {
        text: 'Pages that your role can’t use are hidden from the menu and also can’t be opened by typing the address.',
      },
      { text: 'Submit all your draft templates for approval with one button.' },
      { text: 'The privacy policy was updated.' },
    ],
  },
  {
    date: '2026-10-11',
    title: 'Facebook lead ads',
    items: [
      {
        text: 'Leads from your Facebook lead ads now arrive in your CRM automatically.',
      },
    ],
  },
  {
    date: '2026-10-09',
    title: 'AI that quotes, remote support and permissions per action',
    items: [
      {
        text: 'An AI agent can prepare a quotation and negotiate within the limits you set.',
      },
      {
        text: 'Help customers with maintenance and remote support over WhatsApp and phone menus.',
      },
      {
        text: 'Decide who can add, edit or delete in each area, and the menu shows only what a person can use.',
      },
      {
        text: 'Projection plans, and the option to resell WhatsApp numbers to your own customers.',
      },
    ],
  },
  {
    date: '2026-10-07',
    title: 'Install the app on your phone',
    items: [
      {
        text: 'Install AutoReach on your phone or computer like an app, from your browser.',
      },
      { text: 'Menus follow each person’s role.' },
    ],
  },
  {
    date: '2026-10-04',
    title: 'Dark mode and custom reports',
    items: [
      { text: 'Dark theme, and a cleaner look with better tables and charts.' },
      { text: 'Build your own reports.' },
      { text: 'Contact import fixed to handle more kinds of files.' },
    ],
  },
  {
    date: '2026-10-03',
    title: 'Spares re-order portal and help',
    items: [
      {
        text: 'Spares re-order portal: your customers re-order the parts they use from a link, without calling you.',
      },
      { text: 'Help topics inside the app, and a new landing page.' },
    ],
  },
  {
    date: '2026-09-30',
    title: 'Billing, invoices and WhatsApp calls',
    items: [
      { text: 'Subscription billing with invoices you can download.' },
      {
        text: 'WhatsApp calling: receive and place calls over WhatsApp, with the call recorded in the conversation.',
      },
      { text: 'Re-order flow for spare parts.' },
    ],
  },
  {
    date: '2026-09-27',
    title: 'Quotations on WhatsApp',
    items: [
      { text: 'Send a quotation PDF to the customer on WhatsApp.' },
      { text: 'More of your planned features completed after review.' },
    ],
  },
  {
    date: '2026-09-26',
    title: 'Renewal desk',
    items: [
      {
        text: 'Renewal desk: see which AMCs and warranties are coming due, and follow them up before they lapse.',
        route: '/renewals',
      },
    ],
  },
  {
    date: '2026-09-22',
    title: 'Helpdesk, email and phone calls',
    items: [
      {
        text: 'Service tickets and a helpdesk to track every customer problem.',
        route: '/helpdesk',
      },
      { text: 'Your emails sync into the CRM, and you can see when a mail was opened.' },
      { text: 'Web forms capture enquiries straight from your website.' },
      { text: 'Log phone calls and call through your Exotel number.' },
    ],
  },
  {
    date: '2026-09-21',
    title: 'Catalogue, price lists, e-signature, tasks and meetings',
    items: [
      { text: 'Product catalogue and price lists you can use on quotations.' },
      { text: 'Customers can sign a quotation electronically.' },
      { text: 'Tasks and meeting scheduling.', route: '/meetings' },
    ],
  },
  {
    date: '2026-09-20',
    title: 'Scoring, forecasts, accounts and automation',
    items: [
      { text: 'Lead and deal scores that show who is most likely to buy.' },
      {
        text: 'Enquiries are assigned to your team in rotation, and you can set sales quotas and see a forecast.',
      },
      {
        text: 'Company accounts with parent and child companies, and a way to find and merge duplicates.',
      },
      {
        text: 'Email campaigns with one-click unsubscribe, Facebook Messenger messages, and campaign charts made for you.',
      },
      { text: 'Automations that follow up on their own.', route: '/automations' },
      { text: 'An AI assistant you can ask questions, and password recovery.' },
      { text: 'Connect your CRM and keep it in sync with AutoReach.' },
    ],
  },
  {
    date: '2026-09-14',
    title: 'Voice channels and your own landing page',
    items: [
      { text: 'Voice channels for calls, and updated privacy and billing pages.' },
      { text: 'Each workspace gets its own sign-in landing page.' },
    ],
  },
  {
    date: '2026-09-07',
    title: 'Sign in and workspaces',
    items: [
      { text: 'Sign in with your workspace, username and password, and sign out safely.' },
      { text: 'Manage users, roles and workspaces, and sign up a new workspace yourself.' },
      { text: 'A profile page that shows who you are signed in as.' },
    ],
  },
  {
    date: '2026-09-06',
    title: 'The first version of AutoReach',
    items: [
      {
        text: 'Shared inbox for WhatsApp with attachments, locations and reply buttons, and suggested replies drafted by AI.',
        route: '/inbox',
      },
      {
        text: 'Message templates with a live WhatsApp preview, language versions and an AI draft helper.',
      },
      {
        text: 'Campaigns with A/B tests, automations with wait-for-reply steps, and contact lists with engagement scores.',
      },
      {
        text: 'Pipeline for enquiries and quotations, with lost reasons, conversion reports and a card view of each enquiry.',
      },
      {
        text: 'Machines you have sold, a library of documents with access control, and price lists.',
      },
      {
        text: 'Connect numbers and chat links with QR codes, move a number from another provider, and WhatsApp Flows.',
      },
      {
        text: 'Dashboards, scheduled reports and exports to CSV, Excel and PDF, plus a get-started guide.',
      },
      {
        text: 'Billing with plan usage, connectors to HubSpot, Zapier and Zoho Books, and agency mode to act on behalf of a client.',
      },
    ],
  },
];

/** What's new: the features that have shipped, for the people using them. */
@Component({
  selector: 'ar-whats-new',
  imports: [RouterLink, ArTopbar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar title="What's new" help="The latest features, newest first." />
    <div class="wn">
      @for (r of releases; track r.date) {
        <section class="wn__release" [attr.aria-labelledby]="'wn-' + r.date">
          <p class="wn__date">{{ label(r.date) }}</p>
          <h2 [id]="'wn-' + r.date">{{ r.title }}</h2>
          <ul>
            @for (item of r.items; track item.text) {
              <li>
                {{ item.text }}
                @if (item.route) {
                  <a [routerLink]="item.route">Open</a>
                }
              </li>
            }
          </ul>
        </section>
      }
    </div>
  `,
  styles: `
    @use 'breakpoints' as bp;
    /* The shell is one screen tall; this page scrolls inside it. */
    :host {
      display: flex;
      flex-direction: column;
      min-height: 0;
      min-width: 0;
    }
    .wn {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      box-sizing: border-box;
      width: 100%;
      padding: var(--ar-space-4) var(--ar-space-4) var(--ar-space-8);
      display: grid;
      align-content: start;
      gap: var(--ar-space-5);
    }
    .wn__release li a {
      padding-block: var(--ar-space-1);
    }
    .wn__release {
      min-width: 0;
      overflow-wrap: anywhere;
      padding: var(--ar-space-4) var(--ar-space-4h);
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
    }
    .wn__date {
      margin: 0;
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-xs);
    }
    h2 {
      margin: var(--ar-space-1) 0 var(--ar-space-2h);
      font: 600 var(--ar-fs-lg) var(--ar-font-sans);
    }
    ul {
      margin: 0;
      padding-left: var(--ar-space-4h);
      display: grid;
      gap: var(--ar-space-1h);
    }
    li {
      line-height: 1.5;
    }
    li a {
      margin-left: var(--ar-space-1h);
      font-size: var(--ar-fs-sm);
      white-space: nowrap;
    }
    @include bp.phone {
      .wn {
        gap: var(--ar-space-3h);
        padding: var(--ar-space-3) var(--ar-space-3) var(--ar-space-6);
      }
      .wn__release {
        padding: var(--ar-space-3) var(--ar-space-3h);
      }
      h2 {
        font-size: var(--ar-fs-lg);
      }
      li {
        font-size: var(--ar-fs-md);
      }
    }
  `,
})
export class ArWhatsNew {
  protected readonly releases = RELEASES;

  protected label(date: string): string {
    return new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
}
