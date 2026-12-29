import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { ArIcon } from '@autoreach/ui';

/** AI showcase: each feature plays its own example in the chat panel. */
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

    <div class="stage">
      <div class="list">
        @for (f of features; track f.title; let n = $index) {
          <button type="button" [class.on]="active() === n" [attr.aria-pressed]="active() === n" (click)="pick(n)">
            <strong>{{ f.title }}</strong>
            <small>{{ f.text }}</small>
            @if (active() === n && auto()) {
              <i class="timer"></i>
            }
          </button>
        }
      </div>

      <figure class="demo">
        <div class="head">
          <b>SR</b>
          <span><strong>Sunil Rao</strong><small>Kaveri Packaging · Example</small></span>
        </div>
        @for (n of [active()]; track n) {
          <div class="scene">
            <p class="in">{{ features[n].question }}</p>
            <p class="thinking" aria-hidden="true"><i></i><i></i><i></i></p>
            <div class="ai">
              <span><ar-icon name="sparkle" [size]="12" /> {{ features[n].label }}</span>
              <p>{{ features[n].answer }}</p>
            </div>
            <p class="status">{{ features[n].status }}</p>
          </div>
        }
      </figure>
    </div>

    <div class="voice">
      <h3>AI voice agents for the routine calls</h3>
      <ul>
        @for (c of calls; track c.title) {
          <li><strong>{{ c.title }}</strong><span>{{ c.text }}</span></li>
        }
      </ul>
      <p>On WhatsApp or your phone line. In Pro (₹9,999 a month + GST) and above; calls are paid from your wallet.</p>
    </div>
  `,
  styles: `
    :host { display:block; color:#f8fafc; }
    header { max-width:720px; margin:0 auto 40px; text-align:center; }
    .eyebrow-ai { color:#67e8f9; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
    h2 { margin:8px 0 14px; font-size:clamp(28px,4.4vw,48px); line-height:1.15; }
    h2 span { background:linear-gradient(90deg,#22d3ee,#34d399); -webkit-background-clip:text; background-clip:text; color:transparent; }
    header p { color:#a5b4cf; line-height:1.6; }
    .stage { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr)); gap:28px; }
    .list { display:grid; gap:12px; }
    button { position:relative; overflow:hidden; display:grid; gap:4px; padding:16px 18px; text-align:left; font:inherit; color:inherit;
      cursor:pointer; border-radius:14px; border:1px solid #1e3356; background:#0f1f3a; transition:translate .3s, border-color .3s, background .3s; }
    button small { color:#a5b4cf; line-height:1.5; }
    button.on { translate:6px 0; border-color:#22d3ee; background:#132a4d; }
    button:focus-visible { outline:2px solid #34d399; }
    .timer { position:absolute; left:0; bottom:0; height:3px; width:100%; transform-origin:left; background:#22d3ee; animation:fill 6s linear both; }
    .demo { min-width:0; min-height:420px; margin:0; padding:22px; border-radius:22px; background:#fff; color:#17243a;
      box-shadow:0 0 70px -20px #22d3ee80; }
    .head { display:flex; gap:12px; align-items:center; padding-bottom:14px; border-bottom:1px solid #e2e8f0; }
    .head b { display:grid; place-items:center; width:40px; height:40px; border-radius:50%; background:#e0f2fe; color:#0369a1; }
    .head small { display:block; color:#64748b; }
    .scene p { margin:0; line-height:1.5; }
    .scene .in { width:fit-content; max-width:85%; margin-top:18px; padding:11px 15px; border-radius:4px 16px 16px 16px; background:#f1f5f9; animation:pop .4s both; }
    .thinking { display:flex; gap:5px; height:30px; align-items:center; justify-content:flex-end; animation:hide .1s 1.4s forwards; }
    .thinking i { width:8px; height:8px; border-radius:50%; background:#06b6d4; animation:dot .6s infinite alternate; }
    .thinking i:nth-child(2) { animation-delay:.2s; }
    .thinking i:nth-child(3) { animation-delay:.4s; }
    .ai { margin:4px 0 0 auto; max-width:90%; padding:14px 16px; border-radius:16px 4px 16px 16px; border:1px solid #a5f3fc; background:#ecfeff; animation:pop .5s 1.5s both; }
    .ai span { color:#0369a1; font-weight:700; }
    .scene .status { margin-top:14px; text-align:right; color:#047857; font-weight:600; animation:pop .5s 2.4s both; }
    .voice { margin-top:40px; text-align:center; }
    .voice h3 { margin:0 0 18px; font-size:clamp(20px,2.6vw,28px); }
    .voice ul { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr)); gap:12px; margin:0; padding:0; list-style:none; text-align:left; }
    .voice li { display:grid; align-content:start; gap:6px; padding:18px; border-radius:14px; border:1px solid #1e3356; background:#0f1f3a; }
    .voice li span, .voice p { color:#a5b4cf; line-height:1.5; }
    .voice p { margin:16px 0 0; }
    @keyframes pop { from { opacity:0; translate:0 16px; scale:.96; } }
    @keyframes hide { to { visibility:hidden; } }
    @keyframes dot { to { translate:0 -6px; } }
    @keyframes fill { from { transform:scaleX(0); } }
    @media (prefers-reduced-motion: reduce) { * { animation:none !important; transition:none !important; } .thinking { display:none; } }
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
  protected readonly features = [
    {
      title: 'Suggested replies',
      text: 'Ready-to-send answers in the inbox, written from the conversation so far.',
      question: 'Can you confirm the price and delivery date for the 3 drives?',
      label: 'Suggested reply',
      answer: "I'll send the quotation for 3 drives today, with delivery before 18 Nov.",
      status: 'Waiting for your team to send',
    },
    {
      title: 'Conversation summaries',
      text: 'Long threads condensed to what the customer needs, before you reply.',
      question: '14 messages about servo drives, prices and a plant shutdown…',
      label: 'AI summary',
      answer: 'Wants a quote for 3 replacement servo drives for the line installed in 2023. Needs delivery before the shutdown on 18 Nov.',
      status: 'Ready before you reply',
    },
    {
      title: 'An assistant for common questions',
      text: 'Answers from your own articles inside the reply window, and hands over to a person when unsure.',
      question: 'Can you give a special discount on this order?',
      label: 'Assistant',
      answer: 'I want to get this right, so I am passing you to a person on our team.',
      status: 'Handed over to your team',
    },
    {
      title: 'Templates drafted for you',
      text: 'Describe the message; get Meta-ready template drafts to review and submit.',
      question: 'Draft a friendly AMC renewal reminder.',
      label: 'Template draft',
      answer: 'Hello {{1}}, the AMC for your {{2}} is due on {{3}}. Reply here to renew.',
      status: 'Review, then submit to Meta',
    },
  ];
  protected readonly active = signal(0);
  /** True while the features advance by themselves. */
  protected readonly auto = signal(false);
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          this.auto.set(true);
          this.timer = setInterval(() => this.active.update((n) => (n + 1) % 4), 6000);
        },
        { threshold: 0.2 },
      );
      observer.observe(host);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        clearInterval(this.timer);
      });
    });
  }

  /** A visitor's choice stops the automatic rotation. */
  protected pick(n: number): void {
    clearInterval(this.timer);
    this.auto.set(false);
    this.active.set(n);
  }
}
