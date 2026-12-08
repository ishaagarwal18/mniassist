import { Component, input, output, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { createSlot, provideSlotPanel } from '@autoreach/core/slots/slot';
import { ArSlot } from './slot';

const SLOT = createSlot('test');

@Component({
  selector: 'ar-test-panel',
  template: '<button (click)="closed.emit(5)">{{ label() }}</button>',
})
class TestPanel {
  readonly label = input('none');
  readonly closed = output<number>();
}

@Component({
  imports: [ArSlot],
  template: `<ar-slot [slot]="slot" [panel]="panel()" [inputs]="inputs()" [outputs]="outputs" />`,
})
class Host {
  readonly slot = SLOT;
  readonly panel = signal('p');
  readonly inputs = signal<Record<string, unknown>>({ label: 'one' });
  readonly received: number[] = [];
  readonly outputs = { closed: (v: number) => this.received.push(v) };
}

async function render(providers: ReturnType<typeof provideSlotPanel>[]) {
  TestBed.configureTestingModule({ imports: [Host], providers });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

describe('ArSlot', () => {
  const panel = provideSlotPanel(SLOT, { id: 'p', load: async () => TestPanel });

  it('renders the panel a module provides and sets its inputs', async () => {
    const fixture = await render([panel]);
    expect(fixture.nativeElement.textContent).toContain('one');
  });

  it('keeps inputs in step and forwards outputs', async () => {
    const fixture = await render([panel]);
    fixture.componentInstance.inputs.set({ label: 'two' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('two');
    fixture.nativeElement.querySelector('button').click();
    expect(fixture.componentInstance.received).toEqual([5]);
  });

  it('shows nothing when no module provides the panel', async () => {
    const fixture = await render([]);
    expect(fixture.nativeElement.querySelector('ar-test-panel')).toBeNull();
  });

  it('shows nothing for a panel id that was not provided', async () => {
    TestBed.configureTestingModule({ imports: [Host], providers: [panel] });
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.panel.set('other');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('ar-test-panel')).toBeNull();
  });
});
