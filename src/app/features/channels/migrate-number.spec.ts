import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NumberMigrationService, NumberMigrationStatus } from '../../proxy/channels';
import { TemplateService, TemplateSyncOutcome } from '../../proxy/messaging';
import { ArTopbar } from '../../layout/topbar';
import { ArSelect } from '../../ui/select';
import { ArMigrateNumber } from './migrate-number';

// Keep Syncfusion's mixed CJS/ESM widgets out of Node; the topbar and select are stubbed below.
vi.mock('@syncfusion/ej2-angular-popups', () => ({ DialogComponent: class {} }));
vi.mock('@syncfusion/ej2-angular-navigations', () => ({
  TabAllModule: class {},
  TabComponent: class {},
  TabItemsDirective: class {},
  TabItemDirective: class {},
}));

@Component({ selector: 'ar-topbar', template: '' })
class TopbarStub {
  readonly title = input<string>();
  readonly subtitle = input<string>();
  readonly help = input<string>();
}

@Component({ selector: 'ar-select', template: '' })
class SelectStub {}

const completed = {
  id: 'm1',
  e164: '+919812345678',
  status: NumberMigrationStatus.Completed,
  channelId: 'channel-1',
  source: 1,
  providerName: 'Gupshup',
};

const report = {
  changed: 2,
  canImport: true,
  items: [
    {
      name: 'order_update',
      language: 'en',
      status: 'APPROVED',
      outcome: TemplateSyncOutcome.Adopted,
    },
    {
      name: 'login_code',
      language: 'en',
      status: 'APPROVED',
      outcome: TemplateSyncOutcome.Skipped,
      reason: 'Authentication (one-time passcode) templates are not supported yet.',
    },
    { name: 'welcome', language: 'hi', status: 'PENDING', outcome: TemplateSyncOutcome.Adopted },
  ],
};

describe('Migrate a number: templates panel', () => {
  const migrations = {
    getList: vi.fn(() => of<{ items: object[] }>({ items: [completed] })),
    verify: vi.fn(() => of(completed)),
  };
  const templates = { syncFromMetaWithReport: vi.fn(() => of(report)) };

  beforeEach(() => {
    vi.clearAllMocks();
    migrations.getList.mockImplementation(() => of({ items: [completed] }));
    TestBed.configureTestingModule({
      providers: [
        { provide: NumberMigrationService, useValue: migrations },
        { provide: TemplateService, useValue: templates },
      ],
    }).overrideComponent(ArMigrateNumber, {
      remove: { imports: [ArTopbar, ArSelect] },
      add: { imports: [TopbarStub, SelectStub] },
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  async function open() {
    const fixture = TestBed.createComponent(ArMigrateNumber);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const button = (text: string) =>
      Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(
        (b) => b.textContent?.trim() === text,
      );
    return { fixture, root, button };
  }

  it('shows no templates panel until someone asks for it', async () => {
    const { root } = await open();
    expect(root.querySelector('.tpl')).toBeNull();
  });

  it('lists every template with its outcome, and why the skipped ones were skipped', async () => {
    const { fixture, root, button } = await open();

    button('Check templates')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(templates.syncFromMetaWithReport).toHaveBeenCalledExactlyOnceWith('channel-1');
    const panel = root.querySelector('.tpl')!;
    expect(panel.textContent).toContain('Templates on +919812345678');
    expect(panel.textContent).toContain('1 ready to send');
    expect(panel.textContent).toContain('1 waiting on Meta');
    expect(panel.textContent).toContain('1 could not be imported');
    expect(panel.querySelectorAll('.tpl__row').length).toBe(3);
    expect(panel.textContent).toContain(
      'Authentication (one-time passcode) templates are not supported yet.',
    );
  });

  it('says so when the account has no templates', async () => {
    templates.syncFromMetaWithReport.mockReturnValueOnce(
      of({ changed: 0, canImport: true, items: [] }),
    );
    const { fixture, root, button } = await open();

    button('Check templates')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(root.querySelector('.tpl')!.textContent).toContain(
      'no templates on this WhatsApp account',
    );
  });

  it('explains when the person may not import templates', async () => {
    templates.syncFromMetaWithReport.mockReturnValueOnce(
      of({
        changed: 0,
        canImport: false,
        items: [
          {
            name: 'order_update',
            language: 'en',
            status: 'APPROVED',
            outcome: TemplateSyncOutcome.NotImported,
            reason: 'You need permission to create templates to import this one.',
          },
        ],
      }),
    );
    const { fixture, root, button } = await open();

    button('Check templates')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(root.querySelector('.tpl')!.textContent).toContain('do not have permission');
    expect(root.querySelector('.tpl')!.textContent).toContain('0 ready to send');
  });

  it('keeps the migration result and offers to try again when the check fails', async () => {
    templates.syncFromMetaWithReport.mockReturnValueOnce(
      throwError(() => new Error('Meta did not answer.')),
    );
    const { fixture, root, button } = await open();

    button('Check templates')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const panel = root.querySelector('.tpl')!;
    expect(panel.textContent).toContain('Meta did not answer.');
    expect(panel.textContent).toContain('The number is migrated');
  });
  it('checks the templates by itself the moment a migration finishes', async () => {
    migrations.getList.mockReturnValue(
      of({
        items: [{ ...completed, status: NumberMigrationStatus.CodeRequested, channelId: null }],
      }),
    );
    const { fixture, root, button } = await open();
    const [code, pin] = Array.from(
      root.querySelectorAll<HTMLInputElement>('input.ar-field__input'),
    );
    code.value = '123456';
    code.dispatchEvent(new Event('input'));
    pin.value = '654321';
    pin.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    button('Verify & finish')!.click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(root.querySelector('.tpl')).not.toBeNull();
    });

    expect(migrations.verify).toHaveBeenCalledOnce();
    expect(templates.syncFromMetaWithReport).toHaveBeenCalledExactlyOnceWith('channel-1');
    expect(root.querySelector('.tpl')!.textContent).toContain('1 ready to send');
  });
});
