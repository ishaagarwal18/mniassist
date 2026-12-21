import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { ArLandingEstimator } from './landing-estimator';

describe('Landing savings estimate', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('updates the illustrative time and value when inputs change', () => {
    const fixture = TestBed.createComponent(ArLandingEstimator);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('33.3 h');
    expect(root.textContent).toContain('₹10,000');

    const inputs = root.querySelectorAll('input');
    inputs[0].value = '120';
    inputs[0].dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.textContent).toContain('20 h');
    expect(root.textContent).toContain('₹6,000');
  });

  it('keeps estimates nonnegative when an input is cleared or negative', () => {
    const fixture = TestBed.createComponent(ArLandingEstimator);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const input = root.querySelector('input')!;
    input.value = '-5';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.textContent).toContain('0 h');
    expect(root.textContent).toContain('₹0');
  });
});
