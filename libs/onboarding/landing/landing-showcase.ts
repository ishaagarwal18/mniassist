import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';

@Component({
  selector: 'ar-landing-showcase',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="morph">
      <div class="shape" [style.clip-path]="items[i()].shape" aria-hidden="true"></div>
      <h2>
        MNI Assist handles your
        @for (word of [items[i()].word]; track word) {
          <span class="word" [attr.aria-label]="word">
            @for (c of word.split(''); track $index) {
              <span aria-hidden="true" [style.animation-delay.ms]="$index * 60">{{ c }}</span>
            }
          </span>
        }
      </h2>
    </section>

    <section class="spin" tabindex="0" aria-label="Save time">
      <span>Save</span>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <path d="M30 30H170L30 170H170Z" />
        <circle cx="30" cy="30" r="6" /><circle cx="170" cy="30" r="6" />
        <circle cx="30" cy="170" r="6" /><circle cx="170" cy="170" r="6" />
      </svg>
      <span>Time</span>
    </section>

    <section class="lines">
      <h2>
        <span><b>Automation does</b></span>
        <svg viewBox="0 0 600 60" aria-hidden="true">
          <path pathLength="1" d="M10 5V55M10 30H590M590 5V55" />
        </svg>
        <span><b>the heavy lifting</b></span>
      </h2>
    </section>
  `,
  styles: `
    :host { display:block; }
    section { display:flex; align-items:center; justify-content:center; gap:40px; padding:80px 20px; text-align:center; }
    h2 { margin:0; font-size:clamp(28px,5vw,58px); line-height:1.15; }

    .morph { flex-wrap:wrap; background:#ecfdf5; color:#064e3b; }
    .shape { width:220px; aspect-ratio:1; background:linear-gradient(160deg,#a5f3fc,#2563eb);
      transition:clip-path 1s cubic-bezier(.7,0,.2,1); animation:turn 16s linear infinite; }
    .word { display:block; min-width:9ch; color:#0f766e; }
    .word span { display:inline-block; animation:up .5s both; }

    .spin { background:#fff4e5; color:#431407; font-size:clamp(34px,7vw,90px); font-weight:700; gap:4vw; }
    .spin svg { width:clamp(110px,22vw,260px); fill:none; stroke:#ea580c; stroke-width:2;
      transition:rotate 1.2s cubic-bezier(.3,1.4,.5,1); }
    .spin circle { fill:#ea580c; stroke:none; }
    .spin:hover svg, .spin:focus svg { rotate:360deg; }

    .lines { background:#134e4a; color:#f0fdfa; }
    .lines h2 { width:min(600px,100%); }
    .lines h2 > span { display:block; overflow:hidden; }
    .lines b { display:block; translate:0 110%; transition:translate .8s ease; }
    .lines svg { width:100%; fill:none; stroke:#5eead4; stroke-width:3; }
    .lines path { stroke-dasharray:1; stroke-dashoffset:1; transition:stroke-dashoffset 1.2s .6s ease; }
    .lines.in b { translate:0 0; }
    .lines.in span:last-child b { transition-delay:1.4s; }
    .lines.in path { stroke-dashoffset:0; }

    @keyframes turn { to { rotate:1turn; } }
    @keyframes up { from { opacity:0; translate:0 .6em; } }
    @media (prefers-reduced-motion: reduce) {
      * { animation:none !important; transition:none !important; }
    }
  `,
})
export class ArLandingShowcase {
  protected readonly i = signal(0);
  // Every shape has 8 points so one can turn smoothly into the next.
  protected readonly items = [
    { word: 'enquiries', shape: 'polygon(50% 0,85% 15%,100% 50%,85% 85%,50% 100%,15% 85%,0 50%,15% 15%)' },
    { word: 'quotations', shape: 'polygon(50% 0,63% 37%,100% 50%,63% 63%,50% 100%,37% 63%,0 50%,37% 37%)' },
    { word: 'renewals', shape: 'polygon(30% 0,70% 0,100% 30%,70% 50%,100% 100%,50% 70%,0 100%,0 30%)' },
    { word: 'payments', shape: 'polygon(8% 8%,50% 8%,92% 8%,92% 50%,92% 92%,50% 92%,8% 92%,8% 50%)' },
  ];

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const lines = host.querySelector('.lines')!;
      if (typeof IntersectionObserver === 'undefined') {
        lines.classList.add('in');
        return;
      }
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) lines.classList.add('in');
        },
        { threshold: 0.4 },
      );
      observer.observe(lines);
      const timer = setInterval(() => this.i.update((n) => (n + 1) % this.items.length), 2800);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        clearInterval(timer);
      });
    });
  }
}
