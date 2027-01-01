import { ChangeDetectionStrategy, Component, ElementRef, inject, input, signal } from '@angular/core';

type Step = { title: string; text: string; example: string };

/** Stage tiles that expand into a detail view and shrink back (FLIP technique). */
@Component({
  selector: 'ar-landing-journey',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown.escape)': 'close()', '(document:click)': 'outside($event)' },
  template: `
    <div class="stack" [class.open]="open()">
      <div class="tiles">
        @for (s of steps(); track s.title; let n = $index) {
          <button type="button" class="tile" [style.--n]="n" (click)="show(n)">
            <span>{{ icons[n] }}</span>
            <strong>{{ n + 1 }}. {{ s.title }}</strong>
            <small>{{ s.example }}</small>
          </button>
        }
      </div>

      <article class="detail">
        <div class="visual">
          <img
            src="/landing/industrial-workspace.svg"
            alt="Illustrative MNI Assist workspace"
            width="1120"
            height="680"
            loading="lazy"
          />
        </div>
        <div class="content" aria-live="polite">
          <p>Stage {{ i() + 1 }} of {{ steps().length }}</p>
          <h3>{{ icons[i()] }} {{ steps()[i()].title }}</h3>
          <p>{{ steps()[i()].text }}</p>
          <blockquote>{{ steps()[i()].example }}</blockquote>
          <nav>
            <button type="button" (click)="go(-1)">Previous</button>
            <button type="button" (click)="go(1)">Next stage</button>
            <button type="button" class="close" (click)="close()">All stages</button>
          </nav>
        </div>
      </article>
    </div>
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host { display:block; margin-top:28px; color:#f8fafc; }
    button { font:inherit; color:inherit; cursor:pointer; }
    .stack { display:grid; }
    .tiles, .detail { grid-area:1/1; min-width:0; }
    .tiles { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr)); gap:16px; }
    .tile { display:grid; gap:8px; align-content:center; padding:28px 22px; text-align:left; border-radius:18px;
      border:1px solid #1e4a73; background:#132a4d; transition:opacity .4s, translate .3s, border-color .3s;
      transition-delay:calc(var(--n) * 40ms), 0s, 0s; }
    .tile:hover { translate:0 -6px; border-color:#22d3ee; }
    .tile span { font-size:40px; }
    .tile small { color:#cbd5e1; }
    .open .tiles { visibility:hidden; transition:visibility 0s .5s; }
    .open .tile { opacity:0; }
    .detail { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr)); visibility:hidden;
      overflow:hidden; border-radius:22px; background:#132a4d; border:1px solid #1e4a73; }
    .open .detail { visibility:visible; }
    .visual { display:grid; place-items:center; padding:20px; background:#eef2ff; }
    .visual img { width:100%; height:auto; border-radius:10px; }
    .content { display:grid; align-content:center; gap:12px; padding:28px; }
    .content > * { margin:0; }
    h3 { font-size:30px; }
    blockquote { padding:12px 16px; border-left:3px solid #34d399; background:#07111f; }
    nav { display:flex; flex-wrap:wrap; gap:8px; }
    nav button { padding:10px 18px; border-radius:99px; border:0; background:linear-gradient(100deg,#2563eb,#0891b2); }
    nav .close { background:none; border:1px solid #67e8f9; }
    button:focus-visible { outline:2px solid #34d399; outline-offset:2px; }
    @media (prefers-reduced-motion: reduce) { * { transition:none !important; } }
    @include bp.small {
      .tiles { gap:8px; }
      .tile { grid-template-columns:auto 1fr; gap:2px 12px; padding:12px 14px; border-radius:14px; }
      .tile span { grid-row:1 / span 2; align-self:center; font-size:24px; }
    }
  `,
})
export class ArLandingJourney {
  readonly steps = input.required<Step[]>();
  protected readonly icons = ['💬', '📄', '🔁', '📦', '💳', '🔔'];
  protected readonly open = signal(false);
  protected readonly i = signal(0);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  protected show(n: number): void {
    this.i.set(n);
    this.open.set(true);
    this.morph(n, false);
    this.slide('.content', 'translateY(-40px)', 250);
    requestAnimationFrame(() =>
      this.host.querySelector<HTMLElement>('.close')?.focus({ preventScroll: true }),
    );
  }

  /** A click anywhere outside the open stage brings all stages back. */
  protected outside(event: Event): void {
    const stack = this.host.querySelector('.stack');
    if (stack && !stack.contains(event.target as Node)) this.close(false);
  }

  protected close(refocus = true): void {
    if (!this.open()) return;
    const n = this.i();
    const done = () => {
      this.open.set(false);
      if (refocus) setTimeout(() => this.tile(n).focus({ preventScroll: true }), 80);
    };
    const animation = this.morph(n, true);
    if (animation) animation.onfinish = done;
    else done();
  }

  protected go(step: number): void {
    const total = this.steps().length;
    this.i.set((this.i() + step + total) % total);
    this.slide('.content', `translateX(${step * 60}px)`);
    this.slide('.visual img', 'scale(.92)');
  }

  private tile(n: number): HTMLElement {
    return this.host.querySelectorAll<HTMLElement>('.tile')[n];
  }

  private still(): boolean {
    return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }

  /** Grow the detail panel out of a tile, or shrink it back into that tile. */
  private morph(n: number, back: boolean): Animation | undefined {
    const panel = this.host.querySelector<HTMLElement>('.detail')!;
    if (this.still() || !panel.animate) return undefined;
    const from = this.tile(n).getBoundingClientRect();
    const to = panel.getBoundingClientRect();
    const small = {
      transformOrigin: '0 0',
      transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
      opacity: 0.5,
    };
    const full = { transformOrigin: '0 0', transform: 'none', opacity: 1 };
    return panel.animate(back ? [full, small] : [small, full], {
      duration: 550,
      easing: 'cubic-bezier(.65,0,.25,1)',
    });
  }

  private slide(selector: string, from: string, delay = 0): void {
    const el = this.host.querySelector<HTMLElement>(selector);
    if (this.still() || !el?.animate) return;
    el.animate(
      [{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 450, delay, easing: 'ease-out', fill: 'backwards' },
    );
  }
}
