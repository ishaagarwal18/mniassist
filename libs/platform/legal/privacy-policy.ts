import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { analyticsConfigured, setConsent } from '@autoreach/core/util/analytics';
import { ArBrand } from '@autoreach/layout/brand';

/**
 * Public privacy policy — no auth guard, reachable by Meta's App Review team
 * and by anyone before they ever sign up. Required for WhatsApp Business
 * Platform App Review (go-live tracker a2) and DPDP Act, 2023 §5 (a privacy
 * notice with the data-principal rights, retention and grievance-officer
 * disclosures §5(1) requires).
 *
 * Every factual claim below (data classes, retention days, sub-processors,
 * rights and their 30-day SLA) is taken from the actual domain model —
 * `RetentionPolicy.DefaultDaysFor`, `DataRequestKind`, `ConsentSource` — not
 * invented, so this page does not silently drift from what the product
 * actually does. Contact emails point at mniassist.com (the product domain;
 * confirmed available via registry RDAP — see the go-live tracker's a1/a2
 * notes). What this page still cannot supply on its own: the registered
 * business address and the Grievance Officer's actual name, plus a legal
 * read-through — those are marked `[...]` below and are not optional before
 * this goes live for real; a privacy notice that promises a grievance
 * process with no named officer still fails DPDP §5 on its own terms even
 * with a working email address.
 */
@Component({
  selector: 'ar-privacy-policy',
  imports: [RouterLink, ArBrand],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pp">
      <header class="pp__head">
        <ar-brand />
        <a class="pp__back" routerLink="/">← Back to home</a>
      </header>

      <main class="pp__doc">
        <h1>Privacy Policy</h1>
        <p class="pp__meta">
          Last updated: <strong>30 12 2026</strong> · Applies to the MNI Assist platform operated by
          <strong>Emnisoft Pvt Ltd</strong> ("MNI Assist", "we", "us").
        </p>

        <p>
          MNI Assist is a WhatsApp, SMS, Email, Instagram and Messenger marketing platform built for
          industrial automation businesses in India to reach their own customers. This policy
          explains what personal data we process when a business (a "tenant") uses MNI Assist to
          message <em>its</em> customers ("contacts"), and what data we collect about the tenant's
          own team members who use the product.
        </p>

        <h2>1. What we collect</h2>
        <table class="pp__table">
          <thead>
            <tr>
              <th>Category</th>
              <th>What</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Contact identity</td>
              <td>
                Phone number (WhatsApp/SMS/Voice), email address, Instagram/Messenger identifier,
                display name
              </td>
              <td>
                Entered by the tenant, imported by the tenant, or supplied by the contact when they
                message the tenant first
              </td>
            </tr>
            <tr>
              <td>Message content</td>
              <td>
                The text, media and template content of messages sent and received through the
                platform
              </td>
              <td>The tenant and its contacts, in the course of using the product</td>
            </tr>
            <tr>
              <td>Consent records</td>
              <td>When and how a contact consented to be messaged, and any withdrawal</td>
              <td>
                The tenant's own capture flow (a form, a WhatsApp opt-in, an import, a QR code) or
                an inbound message
              </td>
            </tr>
            <tr>
              <td>Account &amp; billing</td>
              <td>
                Team member names, emails, roles; wallet balance and invoices; GST details where
                applicable
              </td>
              <td>The tenant, at signup and during use</td>
            </tr>
            <tr>
              <td>Technical &amp; usage data</td>
              <td>
                IP address at the point of a consent event; delivery/read status of messages; login
                activity
              </td>
              <td>Automatically, as part of operating the service</td>
            </tr>
            <tr>
              <td>Newsletter subscribers</td>
              <td>
                Email address; when you signed up, confirmed and unsubscribed; the consent notice
                you agreed to; the IP address the sign-up came from. Used only to send the MNI
                Assist newsletter, until you unsubscribe or ask us to erase it
              </td>
              <td>You, through the sign-up box on our website and the confirmation email</td>
            </tr>
            <tr>
              <td>Campaign tags</td>
              <td>
                UTM tags and Google ad click IDs, the page the link opened and when you opened it
              </td>
              <td>
                The link that brought you to our website. Kept in your browser for up to 90 days,
                and saved with your workspace if you create one, so we know which campaign led to it
              </td>
            </tr>
            @if (analytics) {
              <tr>
                <td>Website analytics</td>
                <td>
                  Which public pages you open, the link or ad that brought you, your device and
                  browser, and an approximate location. Cookies set by Google Analytics and Google
                  Ads
                </td>
                <td>
                  Your browser, only if you accept. Google processes it and may do so outside India.
                  <button type="button" class="pp__link" (click)="chooseAgain()">
                    Change your cookie choice
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>

        <h2>2. Why we process it</h2>
        <ul>
          <li>
            To deliver the messages a tenant sends through the platform, and to receive replies on
            the tenant's behalf.
          </li>
          <li>
            To maintain the consent and opt-out record every messaging channel we support legally
            requires (WhatsApp, TRAI's DLT regime for SMS, CAN-SPAM-equivalent practice for email).
          </li>
          <li>
            To operate billing, support and fraud/abuse prevention for the tenant's own account.
          </li>
          <li>
            To meet our own legal obligations — tax records, and responding to a lawful request from
            a regulator or court.
          </li>
        </ul>
        <p>
          We do not sell contact data, and we do not use one tenant's contacts or message content to
          build profiles used for any other tenant, or for advertising.
        </p>

        <h2>3. Who we share it with</h2>
        <p>
          Delivering a message means the channel it travels over necessarily sees it. The
          sub-processors below are the platforms and vendors a tenant's data passes through, each
          acting under its own terms with us:
        </p>
        <ul>
          <li>
            <strong>Meta Platforms, Inc.</strong> — WhatsApp Cloud API, Instagram and Messenger
            sends and receives.
          </li>
          <li><strong>MSG91</strong> — SMS delivery.</li>
          <li><strong>Exotel</strong> — voice calling and IVR.</li>
          <li>
            <strong>Razorpay / PayU</strong> — payment processing for wallet top-ups and
            subscription billing.
          </li>
          <li>
            <strong>Amazon Web Services (AWS)</strong> — production cloud hosting, including
            database, cache, message queues, secret storage and file storage, in the Asia Pacific
            (Mumbai) region in India.
          </li>
          <li>
            <strong>AI and speech services</strong>, only when a tenant turns on a feature that uses
            them. Suggested replies, summaries and assistants send the relevant conversation text to
            <strong>Anthropic</strong>. AI voice calls send the call's audio and what is said on it
            to the services the call is set up to use: <strong>OpenAI</strong>,
            <strong>Sarvam AI</strong>, <strong>Bhashini</strong>, <strong>Deepgram</strong> or
            <strong>ElevenLabs</strong>. Analysis of a call after it ends sends its transcript to
            <strong>OpenAI</strong> or <strong>Anthropic</strong>.
          </li>
        </ul>
        <p>
          Some of these are based outside India (Meta Platforms, Inc., Anthropic, OpenAI, Deepgram
          and ElevenLabs). Where personal data transfers outside India as a result, it is limited to
          what is needed to deliver the message or run the feature the tenant turned on.
        </p>

        <h2>4. How long we keep it</h2>
        <p>
          These are the platform's own configured defaults; a tenant's administrator can change most
          of them. Where a law requires us to keep any of this data for longer, we keep it for as
          long as that law requires.
        </p>
        <ul>
          <li>Conversation history (messages): <strong>2 years</strong></li>
          <li>Media attachments: <strong>1 year</strong></li>
          <li>
            Transcripts of AI voice calls, including test calls: <strong>180 days</strong>, then
            deleted
          </li>
          <li>Recordings of WhatsApp calls: <strong>180 days</strong></li>
          <li>
            Recordings of phone calls are held by the telephony provider the tenant uses, such as
            Exotel, under that provider's retention terms
          </li>
          <li>
            Raw inbound webhook payloads (a short-lived diagnostic copy): <strong>30 days</strong>
          </li>
          <li>
            Data exports generated on request: <strong>30 days</strong>, then automatically deleted
          </li>
          <li>
            Consent records and audit logs: <strong>7 years</strong> — kept longer deliberately,
            since this is the evidence a consent was ever given or withdrawn
          </li>
        </ul>

        <h2>5. Your rights</h2>
        <p>
          If you are a contact a tenant has messaged, or a member of a tenant's team, you can ask
          the tenant (as the party responsible for your data — see §7) to:
        </p>
        <ul>
          <li><strong>Access</strong> a copy of the personal data held about you.</li>
          <li><strong>Correct</strong> inaccurate personal data.</li>
          <li>
            <strong>Erase</strong> your personal data, subject to what we must keep for legal/tax
            reasons.
          </li>
          <li>
            <strong>Withdraw consent</strong> to marketing messages at any time — every marketing
            message includes a way to opt out.
          </li>
        </ul>
        <p>
          Every request like this is logged and answered within <strong>30 days</strong>. To ask a
          tenant to action one of these on MNI Assist's infrastructure, contact us directly (below)
          and we will route it to the responsible tenant and confirm once it is done.
        </p>

        <h2>6. Security</h2>
        <p>
          Tenant data is isolated per workspace at the database level. Access-control tokens and
          channel credentials are stored in an encrypted secret store, never alongside ordinary
          data. Administrative access to the platform is role-permissioned and logged. No security
          measure is perfect; see §8 for how to report a concern.
        </p>

        <h2>7. Who is responsible for your data</h2>
        <p>
          If you received a message through MNI Assist, the business that messaged you (the
          "tenant") is who asked for your consent and is responsible for deciding what to send you —
          they are the data fiduciary under India's Digital Personal Data Protection Act, 2023. MNI
          Assist (Emnisoft Pvt Ltd) processes that data on the tenant's instructions, as its data
          processor / significant processing platform.
        </p>

        <h2>8. Grievance officer &amp; complaints</h2>
        <p>
          Under the DPDP Act, 2023, you can raise a complaint about how your personal data is
          handled with our Grievance Officer:
        </p>
        <p class="pp__callout">
          <strong>Pushpendra Kumar Sikarwar</strong><br />
          Email: <strong>admin&#64;mniassist.com</strong><br />
          Address:
          <strong
            >922/923 Shilp Epitome,B/H Rajpath Club,Off S.G. Highway,Ahmedabad - 380054,Gujarat,
            India</strong
          >
        </p>
        <p>
          We aim to resolve every complaint within 30 days. If you are not satisfied with our
          response, you may escalate it to the <strong>Data Protection Board of India</strong>.
        </p>

        <h2>9. Children</h2>
        <p>
          MNI Assist is a business-to-business messaging tool. It is not directed at children, and
          we do not knowingly process the personal data of anyone under 18 as a contact in their own
          right.
        </p>

        <h2>10. Changes to this policy</h2>
        <p>
          We will update the date at the top of this page when this policy changes, and for a
          material change, tell tenant administrators directly.
        </p>

        <h2>11. Contact us</h2>
        <p>
          Email: <strong>admin&#64;mniassist.com</strong><br />
          Post:
          <strong
            >922/923 Shilp Epitome,B/H Rajpath Club,Off S.G. Highway,Ahmedabad - 380054,Gujarat,
            India</strong
          >
        </p>
      </main>
    </div>
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host {
      display: block;
      min-height: 100dvh;
      background: var(--ar-bg-50);
    }
    .pp {
      max-width: 760px;
      margin: 0 auto;
      padding: var(--ar-space-6) var(--ar-space-5) 80px;
    }
    .pp__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: var(--ar-space-8);
    }
    .pp__back {
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-teal-600);
      text-decoration: none;
    }
    .pp__doc {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-8) var(--ar-space-9) var(--ar-space-10);
      font: 400 var(--ar-fs-md)/1.65 var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .pp__doc h1 {
      font: 700 24px var(--ar-font-sans);
      color: var(--ar-ink-900);
      margin: 0 0 var(--ar-space-1h);
    }
    .pp__doc h2 {
      font: 600 var(--ar-fs-lg) var(--ar-font-sans);
      color: var(--ar-ink-900);
      margin: 30px 0 var(--ar-space-2h);
    }
    .pp__meta {
      color: var(--ar-ink-400);
      font-size: var(--ar-fs-sm);
      margin: 0 0 var(--ar-space-6);
    }
    .pp__doc ul {
      margin: 0 0 var(--ar-space-3);
      padding-left: var(--ar-space-5);
    }
    .pp__doc li {
      margin-bottom: var(--ar-space-1h);
    }
    .pp__link {
      display: block;
      padding: 8px 0 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      text-decoration: underline;
      cursor: pointer;
    }
    .pp__table {
      width: 100%;
      border-collapse: collapse;
      margin: var(--ar-space-3) 0 var(--ar-space-5);
      font-size: var(--ar-fs-md);
    }
    /* Phones: stack each row cleanly so no column clips; narrow tablets scroll horizontally. */
    @include bp.small {
      .pp__table {
        display: block;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
      }
    }
    @include bp.phone {
      .pp__table,
      .pp__table tbody,
      .pp__table tr,
      .pp__table td {
        display: block;
        width: 100%;
        box-sizing: border-box;
      }
      .pp__table thead {
        display: none;
      }
      .pp__table tr {
        margin-bottom: var(--ar-space-2h);
        border: 1px solid var(--ar-line-200);
        border-radius: var(--ar-radius-control);
        overflow: hidden;
      }
      .pp__table td {
        border: 0;
        border-bottom: 1px solid var(--ar-line-200);
      }
      .pp__table td:last-child {
        border-bottom: 0;
      }
      .pp__table td::before {
        display: block;
        margin-bottom: var(--ar-space-0h);
        font-size: var(--ar-fs-xs);
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--ar-ink-500);
      }
      .pp__table td:nth-child(1)::before {
        content: 'Category';
      }
      .pp__table td:nth-child(2)::before {
        content: 'What';
      }
      .pp__table td:nth-child(3)::before {
        content: 'Source';
      }
    }
    .pp__table th,
    .pp__table td {
      text-align: left;
      padding: var(--ar-space-2) var(--ar-space-2h);
      border: 1px solid var(--ar-line-200);
      vertical-align: top;
    }
    .pp__table th {
      background: var(--ar-bg-100);
      font-weight: 600;
    }
    .pp__callout {
      background: var(--ar-bg-100);
      border-radius: var(--ar-radius-control);
      padding: var(--ar-space-3) var(--ar-space-4);
      margin: var(--ar-space-3) 0 var(--ar-space-5);
    }
  `,
})
export class ArPrivacyPolicy {
  protected readonly analytics = analyticsConfigured();

  /** Forgets the choice, which brings the banner back. */
  protected chooseAgain(): void {
    setConsent(null);
  }
}
