import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BusinessCardService } from '@autoreach/api/contacts';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArAccountCardImport, type AccountCardFill } from './account-card-import';

const READ = {
  text: 'Kalyani Forge Pvt Ltd\nPlot 12, MIDC Industrial Estate, Bhosari\nPune 411 026, Maharashtra\nGSTIN 27AABCK1928F1Z8\nwww.kalyaniforge.test',
  sparse: '',
  confidence: 90,
  get reliable() {
    return this.text;
  },
};

function setup(
  read = vi.fn(() =>
    of({
      company: 'Kalyani Forge Pvt Ltd',
      city: 'Pune',
      state: 'Maharashtra',
      address: 'Plot 12, Bhosari, Pune 411 026',
      phones: [],
    }),
  ),
) {
  const toast = { warning: vi.fn(), error: vi.fn(), info: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      { provide: BusinessCardService, useValue: { read } },
      { provide: ToastService, useValue: toast },
    ],
  });
  const fixture = TestBed.createComponent(ArAccountCardImport);
  // The photo and the text engine are not under test: stand in for them.
  const standIn = fixture.componentInstance as unknown as Record<string, unknown>;
  standIn['shrink'] = async () => ({ base64: 'AAAA', mediaType: 'image/jpeg' });
  standIn['recognise'] = async () => READ;
  fixture.detectChanges();
  const fills: AccountCardFill[] = [];
  fixture.componentInstance.fill.subscribe((f) => fills.push(f));
  const el = fixture.nativeElement as HTMLElement;
  const choose = async (index: number, type = 'image/jpeg') => {
    const input = el.querySelectorAll('input[type="file"]')[index] as HTMLInputElement;
    const file = new File(['x'], 'card.jpg', { type });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    fixture.detectChanges();
  };
  return { fixture, el, fills, toast, read, choose };
}

describe('ar-account-card-import', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('fills the form straight from the AI reading, PIN code taken out of the address', async () => {
    const { fills, choose, read } = setup();
    await choose(0);
    expect(read).toHaveBeenCalledWith({ content: 'AAAA', mediaType: 'image/jpeg' });
    expect(fills).toHaveLength(1);
    expect(fills[0].source).toBe('visiting card photo');
    expect(fills[0].values).toMatchObject({
      name: 'Kalyani Forge Pvt Ltd',
      billingPincode: '411026',
      city: 'Pune',
      state: 'Maharashtra',
    });
  });

  it('shows the free reading for review first, and fills the form only when it is accepted', async () => {
    const { fixture, el, fills, choose } = setup();
    await choose(1);
    expect(fills).toHaveLength(0);
    const review = el.querySelector('ar-card-review');
    expect(review).not.toBeNull();
    expect(review?.textContent).toContain('Account name');
    expect(review?.textContent).toContain('GSTIN');
    expect((review?.querySelector('#cr-name') as HTMLInputElement).value).toBe(
      'Kalyani Forge Pvt Ltd',
    );
    expect((review?.querySelector('#cr-gstin') as HTMLInputElement).value).toBe('27AABCK1928F1Z8');
    expect((review?.querySelector('#cr-billingPincode') as HTMLInputElement).value).toBe('411026');

    (review?.querySelector('.cr__apply') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fills).toHaveLength(1);
    expect(fills[0].source).toBe('visiting card photo (free scan)');
    expect(fills[0].values.gstin).toBe('27AABCK1928F1Z8');
    expect(el.querySelector('ar-card-review')).toBeNull();
  });

  it('puts nothing in the form when the review is discarded', async () => {
    const { fixture, el, fills, choose } = setup();
    await choose(1);
    (el.querySelector('.cr__discard') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fills).toHaveLength(0);
    expect(el.querySelector('ar-card-review')).toBeNull();
  });

  it('refuses a file that is not a photo', async () => {
    const { fills, toast, choose } = setup();
    await choose(0, 'application/pdf');
    expect(fills).toHaveLength(0);
    expect(toast.warning).toHaveBeenCalled();
  });
});
