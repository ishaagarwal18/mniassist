import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
} from '@angular/core';

@Component({
  selector: 'ar-landing-showcase',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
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

    @media (prefers-reduced-motion: reduce) {
      * { animation:none !important; transition:none !important; }
    }
  `,
})
export class ArLandingShowcase {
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
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
