import { PermissionService } from '@abp/ng.core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { ConversationLabelService } from '@autoreach/api/messaging/conversation-label.service';
import { InboxService as InboxApi } from '@autoreach/api/messaging/inbox.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArConversationLabelPicker, toggleId } from './conversation-label-picker';

describe('toggleId', () => {
  it('adds a missing id and removes a present one', () => {
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b']);
  });
});

describe('ArConversationLabelPicker', () => {
  it('keeps a toggled label checked when an earlier getContext call resolves afterward', async () => {
    const context$ = new Subject<{ labels?: { id?: string; name?: string; colourHex?: string }[] }>();
    const setForConversation = vi.fn(() => of(undefined));

    TestBed.configureTestingModule({
      imports: [ArConversationLabelPicker],
      providers: [
        provideRouter([]),
        {
          provide: PermissionService,
          useValue: { getGrantedPolicy: () => true, getGrantedPolicy$: () => of(true) },
        },
        { provide: ToastService, useValue: { error: vi.fn() } },
        {
          provide: ConversationLabelService,
          useValue: {
            getList: () => of({ items: [{ id: 'lbl-1', name: 'Test', colourHex: '#EA580C' }] }),
            setForConversation,
          },
        },
        { provide: InboxApi, useValue: { getContext: () => context$.asObservable() } },
      ],
    });

    const fixture = TestBed.createComponent(ArConversationLabelPicker);
    fixture.componentRef.setInput('conversationId', 'conv-1');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.clp__add') as HTMLButtonElement).click();
    fixture.detectChanges();

    const checkbox = fixture.nativeElement.querySelector('input[type="checkbox"]') as HTMLInputElement;
    checkbox.click();
    fixture.detectChanges();
    await fixture.whenStable();

    // Delayed initial context load resolves with empty labels; the toggled label must remain checked.
    context$.next({ labels: [] });
    context$.complete();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(setForConversation).toHaveBeenCalledWith(
      'conv-1',
      { labelIds: ['lbl-1'] },
      { skipHandleError: true },
    );
    expect((fixture.nativeElement.querySelector('input[type="checkbox"]') as HTMLInputElement).checked).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Test');
  });
});
