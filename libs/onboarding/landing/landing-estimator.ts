import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';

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
  protected readonly hoursLabel = computed(() =>
    this.hours().toLocaleString('en-IN', { maximumFractionDigits: 1 }),
  );
  protected readonly valueLabel = computed(() => Math.round(this.value()).toLocaleString('en-IN'));

  protected update(field: 'followups' | 'minutes' | 'hourlyCost', event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = Math.max(0, Math.min(Number(input.max), Number(input.value) || 0));
    this[field].set(value);
  }
}
