import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArIcon } from '@autoreach/ui/icon';

/** The AI section: what stays with a person, and the calls voice agents take. */
@Component({
  selector: 'ar-landing-ai',
  imports: [ArIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <p class="eyebrow-ai"><ar-icon name="sparkle" [size]="13" /> AI built into the work</p>
      <h2>AI that drafts. <span>Your team decides.</span></h2>
      <p>
        MNI Assist's AI reads the conversation and your own knowledge base, then suggests the next
        reply. In the inbox, nothing reaches a customer without a person, unless you switch on the
        assistant. AI voice agents, which you set up yourself, take and make calls.
      </p>
    </header>

    <div class="voice">
      <h3>AI voice agents for the routine calls</h3>
      <ul>
        @for (c of calls; track c.title) {
          <li>
            <strong>{{ c.title }}</strong
            ><span>{{ c.text }}</span>
          </li>
        }
      </ul>
      <p>
        On WhatsApp or your phone line. In Pro (₹9,999 a month + GST) and above; calls are paid from
        your wallet.
      </p>
    </div>
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host {
      display: block;
      color: #f8fafc;
    }
    header {
      max-width: 720px;
      margin: 0 auto 40px;
      text-align: center;
    }
    .eyebrow-ai {
      color: #67e8f9;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    h2 {
      margin: 8px 0 14px;
      font-size: clamp(28px, 4.4vw, 48px);
      line-height: 1.15;
    }
    h2 span {
      background: linear-gradient(90deg, #22d3ee, #34d399);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }
    header p {
      color: #a5b4cf;
      line-height: 1.6;
    }
    .voice {
      margin-top: 0;
      text-align: center;
    }
    .voice h3 {
      margin: 0 0 18px;
      font-size: clamp(20px, 2.6vw, 28px);
    }
    .voice ul {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
      gap: 12px;
      margin: 0;
      padding: 0;
      list-style: none;
      text-align: left;
    }
    .voice li {
      display: grid;
      align-content: start;
      gap: 6px;
      padding: 18px;
      border-radius: 14px;
      border: 1px solid #1e3356;
      background: #0f1f3a;
    }
    .voice li span,
    .voice p {
      color: #a5b4cf;
      line-height: 1.5;
    }
    .voice p {
      margin: 16px 0 0;
    }
    @include bp.small {
      header {
        margin-bottom: 24px;
      }
      h2 {
        font-size: 26px;
      }
      .voice li {
        padding: 14px;
      }
    }
  `,
})
export class ArLandingAi {
  /** What a voice agent does on a call; the same claims the industry pages make. */
  protected readonly calls = [
    {
      title: 'Enquiry calls',
      text: 'Answers, asks what is needed, saves it to the CRM and books a call with your team.',
    },
    {
      title: 'AMC renewal calls',
      text: 'Calls customers whose AMC is ending, tells them which contract and when, and books the renewal or visit.',
    },
    {
      title: 'Payment follow-up calls',
      text: 'Says what is overdue from your accounts system, agrees a payment date and sends a payment link on WhatsApp.',
    },
  ];
}
