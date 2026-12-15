import { PermissionService } from '@abp/ng.core';
import { Component, input, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CollectionService } from '@autoreach/api/integrations/collection.service';
import { TemplateService } from '@autoreach/api/messaging/template.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { CockpitOriginService } from '@autoreach/layout/cockpit-origin.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArDialog } from '@autoreach/ui';
import { ArCollectionsSettingsPage } from './collections-settings-page';

@Component({ selector: 'ar-topbar', template: '' })
class TestTopbar {
  readonly title = input<string>();
  readonly subtitle = input<string>();
  readonly help = input<string>();
}

@Component({
  selector: 'ar-dialog',
  template: '<ng-content /><ng-content select="[dialogActions]" />',
})
class TestDialog {
  readonly title = input<string>();
  readonly dismiss = output<void>();
}

describe('ArCollectionsSettingsPage (days to look for a payment a customer says they made)', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;
  const toast = { success: vi.fn(), error: vi.fn() };

  function setup(claimVerifyDays?: number) {
    api = {
      getSettings: vi.fn().mockReturnValue(
        of({
          enabled: false,
          templateId: null,
          creditDays: 30,
          includePayLink: true,
          payLinkGateway: null,
          ...(claimVerifyDays === undefined ? {} : { claimVerifyDays }),
        }),
      ),
      updateSettings: vi.fn().mockReturnValue(of({})),
    };
    TestBed.configureTestingModule({
      imports: [ArCollectionsSettingsPage],
      providers: [
        provideRouter([]),
        { provide: CollectionService, useValue: api },
        { provide: TemplateService, useValue: { getList: () => of({ items: [] }) } },
        { provide: ToastService, useValue: toast },
        { provide: CockpitOriginService, useValue: { returnUrl: (d: string) => d } },
        {
          provide: PermissionService,
          useValue: { getGrantedPolicy: () => true, getGrantedPolicy$: () => of(true) },
        },
      ],
    }).overrideComponent(ArCollectionsSettingsPage, {
      remove: { imports: [ArTopbar, ArDialog] },
      add: { imports: [TestTopbar, TestDialog] },
    });
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  }

  async function open() {
    const fixture = TestBed.createComponent(ArCollectionsSettingsPage);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    return fixture;
  }

  const box = (f: { nativeElement: HTMLElement }) =>
    f.nativeElement.querySelector('#cl-verify') as HTMLInputElement;
  const save = (f: { nativeElement: HTMLElement }) =>
    [...f.nativeElement.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('Save'),
    ) as HTMLButtonElement;
  const type = (f: { detectChanges(): void }, el: HTMLInputElement, value: string) => {
    el.value = value;
    el.dispatchEvent(new Event('input'));
    f.detectChanges();
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('shows the saved number of days, and 3 when the server has not sent one', async () => {
    setup(6);
    expect(box(await open()).value).toBe('6');
    TestBed.resetTestingModule();
    setup();
    expect(box(await open()).value).toBe('3');
  });

  it('sends the days with the other settings', async () => {
    setup(3);
    const f = await open();
    type(f, box(f), '9');
    save(f).click();
    await f.whenStable();

    expect(api['updateSettings']).toHaveBeenCalledWith(
      expect.objectContaining({ claimVerifyDays: 9, creditDays: 30 }),
    );
  });

  it.each(['0', '15', '2.5', 'abc', ''])('refuses %j and saves nothing', async (value) => {
    setup(3);
    const f = await open();
    type(f, box(f), value);
    save(f).click();
    await f.whenStable();
    f.detectChanges();

    expect(api['updateSettings']).not.toHaveBeenCalled();
    expect(f.nativeElement.textContent).toContain(
      'Days to look for a payment must be a whole number from 1 to 14.',
    );
  });
});
