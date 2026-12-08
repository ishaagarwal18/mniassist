import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NumberMigrationService, NumberMigrationStatus } from '@autoreach/api/channels';
import { TemplateService, TemplateSyncOutcome } from '@autoreach/api/messaging';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArSelect } from '@autoreach/ui/select';
import { ScreenTranslator } from '@autoreach/core/i18n/screen-translator';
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
      reason: 'A one tap one-time-passcode button is not supported (only copy code).',
    },
    { name: 'welcome', language: 'hi', status: 'PENDING', outcome: TemplateSyncOutcome.Adopted },
  ],
};

const importReport = {
  changed: 1,
  canImport: true,
  items: [
    {
      name: 'order_ready',
      language: 'en',
      status: 'DRAFT',
      outcome: TemplateSyncOutcome.Drafted,
      reason: 'Review it, then submit it to Meta.',
    },
    {
      name: 'with_image',
      language: 'en',
      status: 'APPROVED',
      outcome: TemplateSyncOutcome.Skipped,
      reason: 'An image or video header cannot be submitted from here yet.',
    },
  ],
};

describe('Migrate a number: templates panel', () => {
  const migrations = {
    getList: vi.fn(() => of<{ items: object[] }>({ items: [completed] })),
    verify: vi.fn(() => of(completed)),
  };
  const templates = {
    syncFromMetaWithReport: vi.fn(() => of(report)),
    importFromFile: vi.fn(() => of(importReport)),
    submitDrafts: vi.fn(() => of({ submitted: 1, failed: [] as object[] })),
  };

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
      'A one tap one-time-passcode button is not supported (only copy code).',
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
  async function openPanel() {
    const opened = await open();
    opened.button('Check templates')!.click();
    await opened.fixture.whenStable();
    opened.fixture.detectChanges();
    return opened;
  }

  async function chooseFile(opened: Awaited<ReturnType<typeof open>>, text: string) {
    const input = opened.root.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', {
      value: [{ text: async () => text }],
      configurable: true,
    });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor(() => {
      opened.fixture.detectChanges();
      expect(templates.importFromFile).toHaveBeenCalled();
    });
    await opened.fixture.whenStable();
    opened.fixture.detectChanges();
  }

  it('imports the old provider’s file as drafts and says what could not be imported', async () => {
    const opened = await openPanel();

    await chooseFile(opened, '{"data":[]}');

    // The file chooser has a name a screen reader can announce.
    expect(
      opened.root.querySelector('input[type="file"]')!.closest('label')!.textContent,
    ).toContain('Template export file');
    expect(templates.importFromFile).toHaveBeenCalledExactlyOnceWith({
      channelId: 'channel-1',
      json: '{"data":[]}',
    });
    const text = opened.root.querySelector('.tpl__import')!.textContent!;
    expect(text).toContain('1 drafts created');
    expect(text).toContain('1 could not be imported');
    expect(text).toContain('An image or video header cannot be submitted from here yet.');
    expect(text).toContain('Draft created');
    expect(opened.button('Submit drafts for review')).toBeDefined();
  });

  it('submits the drafts for review and reports what Meta took', async () => {
    const opened = await openPanel();
    await chooseFile(opened, '[]');

    opened.button('Submit drafts for review')!.click();
    await opened.fixture.whenStable();
    opened.fixture.detectChanges();

    expect(templates.submitDrafts).toHaveBeenCalledExactlyOnceWith('channel-1');
    expect(opened.root.querySelector('.tpl__import')!.textContent).toContain(
      '1 sent to Meta for review',
    );
  });

  it('shows why a file was refused and offers nothing to submit', async () => {
    templates.importFromFile.mockReturnValueOnce(
      throwError(() => new Error('This is not a list of templates.')),
    );
    const opened = await openPanel();

    await chooseFile(opened, '{"hello":1}');

    expect(opened.root.querySelector('.tpl__import')!.textContent).toContain(
      'This is not a list of templates.',
    );
    expect(opened.button('Submit drafts for review')).toBeUndefined();
  });
  it('renders its text so the screen translator can match it, including counts and the separator dot', async () => {
    const { fixture, root, button } = await open();
    button('Check templates')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    // Entries as the dictionary holds them: whole text nodes, {0} for a value.
    const translator = new ScreenTranslator(root);
    translator.use(
      new Map([
        ['Check again', 'फिर से जाँचें'],
        ['Templates on {0}', '{0} पर टेम्पलेट'],
        ['{0} ready to send', '{0} भेजने के लिए तैयार'],
        ['· {0} waiting on Meta', '· {0} Meta की प्रतीक्षा में'],
        ['· {0} could not be imported', '· {0} आयात नहीं हो सके'],
        ['Template export file', 'टेम्पलेट एक्सपोर्ट फ़ाइल'],
        ['Moving from {0}.', '{0} से स्थानांतरित किया जा रहा है।'],
      ]),
    );

    const text = root.querySelector('.tpl')!.textContent!;
    expect(text).toContain('+919812345678 पर टेम्पलेट');
    expect(text).toContain('1 भेजने के लिए तैयार');
    expect(text).toContain('· 1 Meta की प्रतीक्षा में');
    expect(text).toContain('· 1 आयात नहीं हो सके');
    expect(text).toContain('टेम्पलेट एक्सपोर्ट फ़ाइल');
    expect(
      Array.from(root.querySelectorAll('button')).some(
        (b) => b.textContent?.trim() === 'फिर से जाँचें',
      ),
    ).toBe(true);
    translator.stop();
  });
  it('shows the report the migration already returned instead of asking again', async () => {
    migrations.getList.mockReturnValue(
      of({
        items: [{ ...completed, status: NumberMigrationStatus.CodeRequested, channelId: null }],
      }),
    );
    migrations.verify.mockReturnValueOnce(of({ ...completed, templateReport: report }));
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

    expect(templates.syncFromMetaWithReport).not.toHaveBeenCalled();
    expect(root.querySelector('.tpl')!.textContent).toContain('1 ready to send');
  });

  it('says the templates could not be read, keeps the migration, and offers to try again', async () => {
    migrations.getList.mockReturnValue(
      of({
        items: [{ ...completed, status: NumberMigrationStatus.CodeRequested, channelId: null }],
      }),
    );
    migrations.verify.mockReturnValueOnce(
      of({
        ...completed,
        templateReportError: 'The templates could not be read from the WhatsApp account just now.',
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

    const panel = root.querySelector('.tpl')!;
    expect(panel.textContent).toContain('could not be read');
    expect(panel.textContent).toContain('The number is migrated');
    expect(
      Array.from(panel.querySelectorAll('button')).some(
        (b) => b.textContent?.trim() === 'Check again',
      ),
    ).toBe(true);
    expect(templates.syncFromMetaWithReport).not.toHaveBeenCalled();
  });
});
