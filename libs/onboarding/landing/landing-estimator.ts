import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';

@Component({
  selector: 'ar-landing-estimator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing-estimator.html',
  styleUrl: './landing-estimator.scss',
})
export class ArLandingEstimator {
  protected readonly followups = signal(200);
  protected readonly minutes = signal(10);
  protected readonly hourlyCost = signal(300);
  protected readonly hours = computed(() => (this.followups() * this.minutes()) / 60);
  protected readonly value = computed(() => this.hours() * this.hourlyCost());
  /** Goes from 0 to 1 once, when the card first scrolls into view. */
  private readonly progress = signal(1);
  protected readonly daysLabel = computed(() =>
    (this.hours() / 8).toLocaleString('en-IN', { maximumFractionDigits: 1 }),
  );
  /** Share of one 160-hour working month, capped at 100%. */
  protected readonly meter = computed(() => Math.min(100, (this.hours() / 160) * 100) * this.progress());

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      let frame = 0;
      this.progress.set(0);
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          const start = performance.now();
          const tick = (now: number) => {
            const t = Math.min(1, Math.max(0, (now - start) / 1400));
            this.progress.set(1 - (1 - t) ** 3);
            if (t < 1) frame = requestAnimationFrame(tick);
          };
          frame = requestAnimationFrame(tick);
        },
        { threshold: 0.3 },
      );
      observer.observe(host);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        cancelAnimationFrame(frame);
      });
    });
  }

  protected slide(
    field: 'followups' | 'minutes' | 'hourlyCost',
    event: Event,
    box: HTMLInputElement,
  ): void {
    box.value = (event.target as HTMLInputElement).value;
    this.update(field, event);
  }

  protected readonly hoursLabel = computed(() =>
    (this.hours() * this.progress()).toLocaleString('en-IN', { maximumFractionDigits: 1 }),
  );
  protected readonly valueLabel = computed(() => Math.round(this.value() * this.progress()).toLocaleString('en-IN'));

  protected update(field: 'followups' | 'minutes' | 'hourlyCost', event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = Math.max(0, Math.min(Number(input.max), Number(input.value) || 0));
    this[field].set(value);
  }
}
