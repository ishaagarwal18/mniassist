import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { ArPhoneField } from './phone-field';

@Component({
  imports: [ArPhoneField],
  template: `<ar-phone-field
    [(value)]="value"
    [format]="format()"
    [required]="required()"
    defaultCountry="IN"
  />`,
})
class Host {
  readonly value = signal('');
  readonly format = signal<'digits' | 'plus'>('digits');
  readonly required = signal(false);
}

function setup(initial = '') {
  TestBed.configureTestingModule({ imports: [Host] });
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.value.set(initial);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const box = el.querySelector('input') as HTMLInputElement;
  const select = el.querySelector('select') as HTMLSelectElement;
  const type = (text: string) => {
    box.value = text;
    box.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const pick = (iso: string) => {
    select.value = iso;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };
  return { fixture, el, box, select, type, pick, host: fixture.componentInstance };
}

describe('ar-phone-field', () => {
  it('starts in India and joins the country code to the number', () => {
    const { host, select, type } = setup();
    expect(select.value).toBe('IN');
    type('98123 45678');
    expect(host.value()).toBe('919812345678');
  });

  it('lists the countries with their calling codes, India first', () => {
    const { select } = setup();
    expect(select.options.length).toBeGreaterThan(200);
    expect(select.options[0].textContent?.trim()).toBe('India (+91)');
    expect(
      Array.from(select.options).some((o) =>
        o.textContent?.includes('United Arab Emirates (+971)'),
      ),
    ).toBe(true);
  });

  it('shows the country and number of a saved value', () => {
    const { select, box } = setup('971501234567');
    expect(select.value).toBe('AE');
    expect(box.value).toBe('501234567');
  });

  it('changes the code when the country changes, keeping the number', () => {
    const { host, type, pick } = setup();
    type('501234567');
    pick('AE');
    expect(host.value()).toBe('971501234567');
  });

  it('refuses a number of the wrong length for the country, through the browser validity', () => {
    const { box, type, pick } = setup();
    type('981234567'); // 9 digits: India has 10
    expect(box.validity.customError).toBe(true);
    expect(box.validationMessage).toBe('A number in India has 10 digits. This one has 9.');
    type('9812345678');
    expect(box.validity.valid).toBe(true);
    pick('AE'); // 10 digits in the UAE (8 or 9)
    expect(box.validationMessage).toContain('8 or 9 digits');
  });

  it('writes the message under the field once the box is left', () => {
    const { el, box, type, fixture } = setup();
    type('98123');
    expect(el.querySelector('.ar-field__error')).toBeNull();
    box.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(el.querySelector('.ar-field__error')?.textContent).toContain('10 digits');
    type('9812345678');
    expect(el.querySelector('.ar-field__error')).toBeNull();
  });

  it('takes a pasted country code and the 0 dialled inside the country off the number', () => {
    const { host, box, type } = setup();
    type('+91 98123 45678');
    expect(box.value).toBe('9812345678');
    expect(host.value()).toBe('919812345678');
    type('098123 45678');
    expect(box.value).toBe('9812345678');
  });

  it('is empty, not a bare country code, until a number is typed', () => {
    const { host, type } = setup();
    type('');
    expect(host.value()).toBe('');
  });

  it('can give the number with a plus', () => {
    const { host, type, fixture } = setup();
    host.format.set('plus');
    fixture.detectChanges();
    type('9812345678');
    expect(host.value()).toBe('+919812345678');
  });

  it('follows a value set from outside', () => {
    const { host, select, box, fixture } = setup();
    host.value.set('14155550123');
    fixture.detectChanges();
    expect(select.value).toBe('US');
    expect(box.value).toBe('4155550123');
    host.value.set('');
    fixture.detectChanges();
    expect(box.value).toBe('');
  });

  it('is required when the form says so', () => {
    const { host, box, fixture } = setup();
    host.required.set(true);
    fixture.detectChanges();
    expect(box.validity.valueMissing).toBe(true);
  });

  it('reads an older saved number with no code as an Indian number, not as a code followed by digits', () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.format.set('plus');
    fixture.componentInstance.value.set('98220 12345');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect((el.querySelector('select') as HTMLSelectElement).value).toBe('IN');
    expect((el.querySelector('input') as HTMLInputElement).value).toBe('9822012345');
  });

  it('can leave the message to the page, keeping the browser validity', () => {
    TestBed.configureTestingModule({
      imports: [ArPhoneField],
    });
    const fixture = TestBed.createComponent(ArPhoneField);
    fixture.componentRef.setInput('showMessage', false);
    fixture.detectChanges();
    const box = (fixture.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    box.value = '98123';
    box.dispatchEvent(new Event('input'));
    box.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(box.validationMessage).toContain('10 digits');
    expect((fixture.nativeElement as HTMLElement).querySelector('.ar-field__error')).toBeNull();
  });
});
