import { PlanService } from '@autoreach/core/services/plan.service';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { VoiceChannelService } from '@autoreach/api/voice/voice-channel.service';
import type { ChipTone } from '@autoreach/ui/chip';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArMyMentions } from './my-mentions';
import { ArConversationNotes } from './conversation-notes';
import { ActivityDirectory } from '@autoreach/core/services/activity-directory';
import { ArConversationLabelPicker } from './conversation-label-picker';
import { ArCannedReplyPicker } from './canned-reply-picker';
import { SNOOZE_CHOICES, SnoozeChoice, snoozeUntil } from './snooze.logic';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  ElementRef,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SmsChannelService, SmsTemplateDto } from '@autoreach/api/sms/sms-channel.service';
import { InboxService } from '@autoreach/core/services/inbox.service';
import { previewSms, sendableSmsTemplates, smsVariablesComplete } from './sms-logic';
import { PermissionService } from '@abp/ng.core';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { PaymentService } from '@autoreach/api/payments/payment.service';
import { amountProblem } from '@autoreach/core/util/payment-logic';
import { Conversation } from '@autoreach/core/models/conversation.model';
import { untilLabel } from '@autoreach/core/util/format';
import { tickingNow } from '@autoreach/core/util/now';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArAvatar, ArButton, ArChip, ArDialog, ArIcon, ArSearchBox, ArState } from '@autoreach/ui';
import { ArSelect } from '@autoreach/ui/select';
import { ChannelService } from '@autoreach/core/services/channel.service';
import { ArChannelHealthStrip } from '@autoreach/ui/channel-health-strip';
import { ArDocumentPicker, PickedDocument } from './document-picker';
import { ArSlot } from '@autoreach/ui/slot';
import { COMMUNICATION_SLOT } from '../communication.slot';
import { InboxService as InboxApi } from '@autoreach/api/messaging/inbox.service';
import {
  WhatsAppCallService,
  CallPermissionDto,
} from '@autoreach/api/messaging/whats-app-call.service';
import {
  PhotoDraftDto,
  PhotoQuoteService,
  PhotoReadingDto,
} from '@autoreach/api/pipeline/photo-quote.service';
import { BoqImportService } from '@autoreach/api/pipeline/boq-import.service';
import { inr } from '@autoreach/core/util/format';
import { RouterLink } from '@angular/router';
import { WhatsAppCallSession } from '@autoreach/core/services/whatsapp-call.session';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { persistedToggle } from '@autoreach/core/util/persisted-toggle';

import { ConversationState } from '@autoreach/api/messaging/conversation-state.enum';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { ArAuthHref, ArAuthSrc } from '@autoreach/core/media/protected-media';
import { ArShareLocationDialog, SharedLocation } from './share-location-dialog';
import { ArConversationWorkStatus, workChipFor } from './conversation-work-status';
import { channelBadge, clockTime, dayHeading, statusTicks } from './thread-display.logic';
@Component({
  selector: 'ar-inbox',
  imports: [
    ArState,
    ArConversationWorkStatus,
    ArMyMentions,
    ArConversationLabelPicker,
    ArConversationNotes,
    ArCannedReplyPicker,
    ArAuthHref,
    ArAuthSrc,
    ArShareLocationDialog,
    ArSlot,
    ArTopbar,
    ArAvatar,
    ArChip,
    ArIcon,
    ArButton,
    ArDialog,
    ArSearchBox,
    ArChannelHealthStrip,
    ArDocumentPicker,
    RouterLink,
    ArSelect,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeMenus()',
    '(document:click)': 'onOutsideClick($event)',
    '(document:visibilitychange)': 'readIfOnScreen()',
    // Phones: with a conversation open the page header above it is hidden (inbox-3.scss).
    '[class.ar-inbox--thread]': "phonePane() === 'thread'",
  },
  templateUrl: './inbox.html',
  // Split in three so each stays under the 16 kB per-stylesheet budget; applied in this order.
  styleUrls: ['./inbox.scss', './inbox-2.scss', './inbox-3.scss'],
})
export class ArInbox {
  private readonly toasts = inject(ToastService);
  private readonly dialogs = inject(ConfirmService);
  private readonly inbox = inject(InboxService);
  private readonly channels = inject(ChannelService);

  /** Re-emits every 30 seconds so every countdown below recomputes on its own. */
  private readonly now = tickingNow(30_000);

  protected readonly channel = this.channels.active;
  protected readonly conversations = this.inbox.conversations;

  /** The list can fold to a strip of avatars, for more room to read and write. */
  protected readonly listCollapsed = persistedToggle('ar.inbox.listCollapsed');
  /** Collapsible right customer details sidebar */
  protected readonly infoOpen = persistedToggle('ar.inbox.infoOpen', false);
  /** Phones: the thread header folds its second row (status, label, call, summarise) and the team notes behind this. */
  protected readonly headOpen = signal(false);
  protected readonly listQuery = signal('');
  // Two or more letters go to the server, which also searches what was said in the messages; one letter filters what is loaded.
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly pushSearch = effect(() => {
    const q = this.listQuery().trim();
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.inbox.filter.set(q.length >= 2 ? q : ''), 350);
  });
  protected readonly shownConversations = computed(() => {
    const q = this.listQuery().trim().toLowerCase();
    const all = this.conversations();
    if (!q || q.length >= 2) return all;
    return all.filter((c) =>
      [c.contactName, c.company, c.snippet, c.channel].some((v) => v?.toLowerCase().includes(q)),
    );
  });
  protected readonly selected = this.inbox.selected;

  /**
   * What a screen reader hears when a customer's message arrives in the open conversation. Opening a
   * conversation announces nothing (the whole thread would be read out); only new incoming messages do.
   */
  protected readonly liveAnnouncement = signal('');
  private lastSeen: { id: string; count: number } | null = null;
  private readonly announceNewMessages = effect(() => {
    const t = this.selected();
    if (!t) {
      this.lastSeen = null;
      return;
    }
    const count = t.messages.length;
    const prev = this.lastSeen;
    this.lastSeen = { id: t.id, count };
    if (!prev || prev.id !== t.id || count <= prev.count) return;
    const fresh = t.messages.slice(prev.count).filter((m) => m.direction === 'in');
    if (!fresh.length) return;
    const last = fresh[fresh.length - 1];
    const text = (last.body ?? '').trim().slice(0, 140);
    untracked(() =>
      this.liveAnnouncement.set(`New message from ${t.contactName}${text ? ': ' + text : ''}`),
    );
  });
  /** A customer's message that arrives in the conversation being read is read; it should not count as unread. */
  private seenInbound: { id: string; messages: Set<string> } | null = null;
  private unreadArrival: string | null = null;
  private readonly readArrivals = effect(() => {
    const t = this.selected();
    const inbound = t?.messages.filter((m) => m.direction === 'in').map((m) => m.id) ?? [];
    const seen = this.seenInbound;
    // An empty thread is one still loading: what it loads with has not just arrived.
    this.seenInbound = t && t.messages.length ? { id: t.id, messages: new Set(inbound) } : null;
    if (!t || !seen || seen.id !== t.id || !inbound.some((id) => !seen.messages.has(id))) return;
    this.unreadArrival = t.id;
    untracked(() => this.readIfOnScreen());
  });

  /** Not while the tab is in the background, or (on a phone) while the list covers the thread. */
  protected readIfOnScreen(): void {
    const id = this.unreadArrival;
    if (!id || id !== this.selectedId() || document.visibilityState !== 'visible') return;
    if (!this.scroller()?.nativeElement.getClientRects().length) return;
    this.unreadArrival = null;
    this.inbox.markRead(id);
  }

  protected readonly unassigned = computed(() => this.inbox.unassignedCount() ?? 0);

  // ---- Filters ---------------------------------------------------------------------------
  protected readonly Status = ConversationState;
  protected readonly counts = this.inbox.counts;
  protected readonly listLoaded = this.inbox.listLoaded;
  protected readonly listFailed = this.inbox.listFailed;
  protected retryList(): void {
    this.inbox.retryList();
  }
  protected readonly state = this.inbox.state;
  protected readonly unreadOnly = this.inbox.unreadOnly;
  protected readonly closingSoon = this.inbox.windowClosingSoon;
  protected readonly filtersOpen = signal(false);
  private readonly me = inject(CurrentUserService);
  protected readonly hasNumber = computed(() => this.channels.channels().length > 0);

  /** Only conversations assigned to the signed-in person. */
  protected readonly mineOnly = computed(() => {
    const a = this.assignee();
    return !!a && a.id === this.me.id();
  });

  protected readonly filterCount = computed(
    () =>
      (this.state() !== null ? 1 : 0) +
      (this.unreadOnly() ? 1 : 0) +
      (this.closingSoon() ? 1 : 0) +
      (this.assignee() ? 1 : 0),
  );

  protected setMine(on: boolean): void {
    const id = this.me.id();
    this.assignee.set(on && id ? { id, name: 'you' } : null);
  }

  protected clearFilters(): void {
    this.state.set(null);
    this.unreadOnly.set(false);
    this.closingSoon.set(false);
    this.assignee.set(null);
    this.listQuery.set('');
  }

  /** The whole composer hinges on this: with the window open, replies are
   *  free-form and cost nothing; once it closes, only an approved template
   *  can reopen the conversation. */
  protected readonly selectedId = this.inbox.selectedId;

  protected readonly windowLeft = computed(() => {
    const thread = this.selected();
    return thread ? untilLabel(thread.window.expiresAt, this.now()) : null;
  });

  /** The call dialog, open for the selected conversation's contact. */
  protected readonly calling = signal(false);

  protected readonly windowOpen = computed(
    () => !!this.selected()?.windowless || this.windowLeft() !== null,
  );

  protected readonly workChipFor = workChipFor;

  protected windowChipFor(c: Conversation): { label: string; tone: 'teal' | 'bad' } | null {
    if (c.windowless) return null;
    const left = untilLabel(c.window.expiresAt, this.now());
    return left
      ? { label: `Window open · ${left}`, tone: 'teal' }
      : { label: 'Window closed', tone: 'bad' };
  }

  // ---- Display helpers and layout -----------------------------------------------------------
  protected readonly dayHeading = dayHeading;
  protected readonly clockTime = clockTime;
  protected readonly statusTicks = statusTicks;
  protected readonly channelBadge = channelBadge;

  /** The header's two grouped menus: every way to call, and the less-used actions. */
  protected readonly callMenuOpen = signal(false);
  private readonly plan = inject(PlanService);
  /** Phone calls (the carrier line) and WhatsApp calls are two host switches; each hides its own menu entries. */
  /** The host has WhatsApp switched on for this workspace: the template button and the closed-window notice only make sense then. */
  protected readonly whatsAppOn = computed(() => !this.plan.isSwitchedOff('WhatsApp'));
  protected readonly phoneCallsOn = computed(() => !this.plan.isSwitchedOff('Voice'));
  protected readonly whatsAppCallsOn = computed(
    () => !this.plan.isSwitchedOff('WhatsApp') && !this.plan.isSwitchedOff('WhatsAppCalls'),
  );
  protected readonly moreOpen = signal(false);

  protected closeMenus(): void {
    this.callMenuOpen.set(false);
    this.moreOpen.set(false);
    this.snoozeOpen.set(false);
    this.assignOpen.set(false);
    this.filtersOpen.set(false);
    // Escape left the "My @mentions" panel open, over the header buttons.
    this.mentionsOpen.set(false);
  }

  /** A click anywhere outside a header menu (or its button) closes it. */
  protected onOutsideClick(event: Event): void {
    const path = event.composedPath();
    const inside = (name: string) =>
      path.some((el) => el instanceof HTMLElement && el.classList.contains(name));
    if (!inside('inbox__filters')) this.filtersOpen.set(false);
    if (!inside('inbox__mentions')) this.mentionsOpen.set(false);
    if (inside('thread__snooze')) return;
    this.callMenuOpen.set(false);
    this.moreOpen.set(false);
    this.snoozeOpen.set(false);
    this.assignOpen.set(false);
  }

  /** Opens one header menu and closes the others. */
  protected toggleMenu(which: 'call' | 'more' | 'snooze'): void {
    const open = { call: this.callMenuOpen, more: this.moreOpen, snooze: this.snoozeOpen }[which]();
    this.closeMenus();
    if (!open)
      ({ call: this.callMenuOpen, more: this.moreOpen, snooze: this.snoozeOpen })[which].set(true);
  }

  /** The quick tabs above the list; each maps onto the filters the list already has. */
  protected readonly quickTab = computed<'all' | 'mine' | 'unread' | 'soon'>(() =>
    this.mineOnly() ? 'mine' : this.unreadOnly() ? 'unread' : this.closingSoon() ? 'soon' : 'all',
  );

  protected setTab(tab: 'all' | 'mine' | 'unread' | 'soon'): void {
    this.unreadOnly.set(tab === 'unread');
    this.closingSoon.set(tab === 'soon');
    this.setMine(tab === 'mine');
  }

  /** Enter sends; Shift+Enter starts a new line. Typing in an IME (composition) never sends. */
  protected onComposerKey(e: KeyboardEvent): void {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    void this.send();
  }

  /** A closed window reopens only with an approved template: the Message customer page sends one. */
  protected openTemplate(contactId: string | undefined): void {
    if (contactId) void this.router.navigate(['/contacts', contactId, 'message']);
  }

  /** The thread opens at the newest message and follows new ones as they arrive. */
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly followThread = effect(() => {
    const t = this.selected();
    const count = t?.messages.length ?? 0;
    const el = this.scroller()?.nativeElement;
    if (!el || !count) return;
    setTimeout(() => (el.scrollTop = el.scrollHeight));
  });

  /** Menus, suggestions and drafts of one conversation don't follow you to the next. */
  private lastThreadId: string | null = null;
  private readonly resetOnSwitch = effect(() => {
    const id = this.selectedId();
    if (id === this.lastThreadId) return;
    this.lastThreadId = id;
    untracked(() => {
      this.closeMenus();
      this.suggestions.set([]);
      this.cannedOpen.set(false);
    });
  });

  /**
   * Phones show one pane at a time: the conversation list, or the open conversation with a Back button.
   * Wider screens show both and ignore this.
   */
  protected readonly phonePane = signal<'list' | 'thread'>('list');

  protected select(id: string): void {
    this.inbox.select(id);
    this.phonePane.set('thread');
  }

  protected backToList(): void {
    this.phonePane.set('list');
  }

  // ---- Composer -----------------------------------------------------------

  protected readonly draft = signal('');
  protected readonly attached = signal<PickedDocument | null>(null);
  protected readonly pickerOpen = signal(false);
  protected readonly sending = signal(false);

  // ---- AI reply suggestions (M06-12) ------------------------------------
  protected readonly suggestions = signal<string[]>([]);
  protected readonly suggestBusy = signal(false);

  protected async suggestReplies(): Promise<void> {
    this.suggestBusy.set(true);
    try {
      this.suggestions.set(await this.inbox.suggestReplies());
    } finally {
      this.suggestBusy.set(false);
    }
  }

  // ---- Hand-off summary (Q5) -------------------------------------------------------------------------------------------
  private readonly inboxApi = inject(InboxApi);
  protected readonly summary = signal<{
    conversationId: string;
    text: string | null;
    by: string;
  } | null>(null);
  protected readonly summaryBusy = signal(false);

  // ---- snooze, auto-assign, mentions ---------------------------------
  protected readonly snoozeChoices = SNOOZE_CHOICES;
  protected readonly cannedOpen = signal(false);

  /** A saved reply goes into the draft (after anything already typed) for a last look before sending. */
  protected useCanned(text: string): void {
    const current = this.draft().trim();
    this.draft.set(
      current
        ? `${current}
${text}`
        : text,
    );
    this.cannedOpen.set(false);
  }
  protected readonly snoozeOpen = signal(false);
  protected readonly mentionsOpen = signal(false);
  protected readonly threadBusy = signal<string | null>(null);

  protected async snooze(conversationId: string, choice: SnoozeChoice): Promise<void> {
    this.snoozeOpen.set(false);
    const until = snoozeUntil(choice);
    await this.threadAction('snooze', async () => {
      await this.inbox.snooze(conversationId, until);
      this.toasts.success(
        `Snoozed until ${until.toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}. A reply from the customer brings it back.`,
        'Inbox',
      );
    });
  }

  // ---- Assign, resolve, reopen ---------------------------------------------------------------------
  private readonly directory = inject(ActivityDirectory);
  protected readonly people = this.directory.users;
  protected readonly assignOpen = signal(false);
  protected readonly canAssign = grantedPolicy('AutoReach.Inbox.Assign', inject(PermissionService));
  protected readonly canReply = grantedPolicy('AutoReach.Inbox.Reply', inject(PermissionService));

  protected openAssign(): void {
    this.assignOpen.update((o) => !o);
    if (this.assignOpen()) void this.directory.load();
  }

  protected async assignTo(conversationId: string, userId: string | null): Promise<void> {
    this.assignOpen.set(false);
    await this.threadAction('assign-to', async () => {
      await this.inbox.assignTo(conversationId, userId);
      const who = userId ? this.directory.nameOf(userId) : null;
      this.toasts.success(who ? `Assigned to ${who}.` : 'Back in the unassigned queue.', 'Inbox');
    });
  }

  protected async resolve(conversationId: string): Promise<void> {
    await this.threadAction('resolve', async () => {
      await this.inbox.close(conversationId);
      this.toasts.success('Resolved. A new message from the customer opens it again.', 'Inbox');
    });
  }

  protected async reopen(conversationId: string): Promise<void> {
    await this.threadAction('reopen', async () => {
      await this.inbox.reopen(conversationId);
      this.toasts.success('Conversation reopened.', 'Inbox');
    });
  }

  protected async autoAssign(conversationId: string): Promise<void> {
    await this.threadAction('assign', async () => {
      await this.inbox.autoAssign(conversationId);
      this.toasts.success('Assigned by your routing rules.', 'Inbox');
    });
  }

  protected openMention(conversationId: string): void {
    this.mentionsOpen.set(false);
    this.inbox.select(conversationId);
    this.phonePane.set('thread');
  }

  private async threadAction(key: string, work: () => Promise<void>): Promise<void> {
    this.threadBusy.set(key);
    try {
      await work();
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, 'That did not work. Try again.'), 'Inbox');
    } finally {
      this.threadBusy.set(null);
    }
  }

  protected async summarise(conversationId: string): Promise<void> {
    this.summaryBusy.set(true);
    try {
      const r = await firstValueFrom(this.inboxApi.summarise(conversationId));
      this.summary.set({ conversationId, text: r.summary ?? null, by: r.providerName });
    } catch (e: unknown) {
      this.summary.set({
        conversationId,
        text: null,
        by: this.problem(e, 'The summary could not be written.'),
      });
    } finally {
      this.summaryBusy.set(false);
    }
  }

  // ---- Quote from a nameplate or RFQ photo (S2) ------------------------------------------------------------------------
  private readonly photos = inject(PhotoQuoteService);
  protected readonly photo = signal<{ conversationId: string; messageId: string } | null>(null);
  protected readonly photoReading = signal<PhotoReadingDto | null>(null);
  protected readonly photoDraft = signal<PhotoDraftDto | null>(null);
  protected readonly photoBusy = signal(false);
  protected readonly photoError = signal<string | null>(null);
  /** The customer's other readable attachments in this conversation, and the ones chosen to go into the same draft. */
  protected readonly photoOthers = signal<{ id: string; label: string }[]>([]);
  protected readonly photoMore = signal<string[]>([]);
  /** Files read into one draft besides the first: twelve in all (DraftQuoteFromPhotoInput.MaxMoreFiles). */
  protected readonly maxMoreFiles = 11;
  private readonly mayQuote = grantedPolicy(
    'AutoReach.Quotations.Create',
    inject(PermissionService),
  );
  /** The longer route for a BOQ: read in the background, then every line checked on the review page before a draft is made. */
  private readonly boqImports = inject(BoqImportService);
  private readonly router = inject(Router);
  protected readonly mayImport = grantedPolicy(
    'AutoReach.Quotations.Import',
    inject(PermissionService),
  );
  /** Photos can be read only with an AI model set up; until then "Quote from this photo" isn't offered (it could only fail). */
  private readonly photosReadable = signal(false);
  protected readonly canQuote = computed(() => this.mayQuote() && this.photosReadable());

  // ---- Spares re-order portal: send this customer their personal link -------------------------------------------------
  protected readonly canReorder = grantedPolicy(
    'AutoReach.ReorderPortal.SendLinks',
    inject(PermissionService),
  );
  protected readonly reorderFor = signal<{ id: string; name: string } | null>(null);
  protected readonly slot = COMMUNICATION_SLOT;
  protected readonly reorderOutputs = { closed: () => this.reorderFor.set(null) };
  protected readonly callOutputs = { closed: () => this.calling.set(false) };

  protected async readPhoto(
    conversationId: string,
    messageId: string,
    messages: readonly {
      id: string;
      direction: string;
      media?: { kind: string; mimeType: string; fileName?: string | null } | null;
    }[] = [],
  ): Promise<void> {
    this.photo.set({ conversationId, messageId });
    this.photoMore.set([]);
    this.photoOthers.set(
      messages
        .filter(
          (m) =>
            m.id !== messageId &&
            m.direction === 'in' &&
            !!m.media &&
            (m.media.kind === 'image' || this.isQuotable(m.media.mimeType)),
        )
        .slice(-12)
        .map((m) => ({
          id: m.id,
          label: m.media!.kind === 'image' ? 'Photo' : m.media!.fileName || 'Document',
        })),
    );
    this.photoReading.set(null);
    this.photoDraft.set(null);
    this.photoError.set(null);
    this.photoBusy.set(true);
    try {
      this.photoReading.set(await firstValueFrom(this.photos.read({ conversationId, messageId })));
    } catch (e: unknown) {
      this.photoError.set(this.problem(e, 'The file could not be read.'));
    } finally {
      this.photoBusy.set(false);
    }
  }

  protected async draftFromPhoto(): Promise<void> {
    const p = this.photo();
    if (!p) return;
    this.photoBusy.set(true);
    this.photoError.set(null);
    try {
      this.photoDraft.set(
        await firstValueFrom(
          this.photos.draft({ ...p, enquiryId: null, moreMessageIds: this.photoMore() }),
        ),
      );
    } catch (e: unknown) {
      this.photoError.set(this.problem(e, 'The quotation could not be drafted.'));
    } finally {
      this.photoBusy.set(false);
    }
  }

  /** Starts a BOQ import from this file (and any others ticked) and opens its review page. */
  protected async reviewFromPhoto(): Promise<void> {
    const p = this.photo();
    if (!p) return;
    this.photoBusy.set(true);
    this.photoError.set(null);
    try {
      const started = await firstValueFrom(
        this.boqImports.startFromConversation({
          conversationId: p.conversationId,
          messageIds: [p.messageId, ...this.photoMore()],
        }),
      );
      this.photo.set(null);
      await this.router.navigate(['/quotations/import', started.id]);
    } catch (e: unknown) {
      this.photoError.set(this.problem(e, 'The file could not be sent for review.'));
    } finally {
      this.photoBusy.set(false);
    }
  }

  protected toggleMore(id: string, on: boolean): void {
    this.photoMore.update((ids) =>
      on
        ? [...ids.filter((x) => x !== id), id].slice(0, this.maxMoreFiles)
        : ids.filter((x) => x !== id),
    );
  }

  /** PDFs, Excel (.xlsx and .xls) sheets and CSVs can be read into a draft quote; images have their own button. */
  protected isQuotable(mimeType: string): boolean {
    return [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
    ].includes(mimeType);
  }

  protected money(paise: number | null | undefined): string {
    return paise == null ? '—' : inr(paise);
  }

  protected matchLabel(match: string): string {
    return match === 'exact' ? 'In catalogue' : match === 'similar' ? 'Similar part' : 'Not found';
  }

  // ---- WhatsApp call permission (M3) -----------------------------------------------------------------------------------
  private readonly callsApi = inject(WhatsAppCallService);
  protected readonly calls = inject(WhatsAppCallSession);
  protected readonly callPermission = signal<{
    conversationId: string;
    value: CallPermissionDto | null;
    note?: string;
  } | null>(null);

  /** The customer's current answer to a call-permission request, loaded when a WhatsApp conversation opens. */
  protected readonly permission = signal<{
    conversationId: string;
    value: CallPermissionDto | null;
  } | null>(null);
  private readonly loadPermission = effect(() => {
    const t = this.selected();
    const id = t && !t.channel && !t.sms ? t.id : null;
    if (!id || untracked(() => this.permission()?.conversationId) === id) return;
    untracked(() => {
      this.permission.set(null);
      firstValueFrom(this.callsApi.getPermission(id, { skipHandleError: true }))
        .then((value) => {
          if (this.selected()?.id === id) this.permission.set({ conversationId: id, value });
        })
        .catch(() => undefined);
    });
  });

  /** What the chip beside "Ask to call" says, or null when nothing has been asked yet. */
  protected permissionLabel(p: CallPermissionDto | null): { text: string; tone: ChipTone } | null {
    if (!p) return null;
    const until = p.expiresAtUtc ? new Date(p.expiresAtUtc) : null;
    const day = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    if (p.state === 'Granted' && p.canCall)
      return {
        text: p.isPermanent
          ? 'Calls allowed'
          : until
            ? `Calls allowed until ${day(until)}`
            : 'Calls allowed',
        tone: 'good',
      };
    if (p.state === 'Granted') return { text: 'Permission expired', tone: 'warn' };
    if (p.state === 'Declined') return { text: 'Declined calls', tone: 'bad' };
    return { text: `Asked ${day(new Date(p.requestedAtUtc))}, no answer yet`, tone: 'neutral' };
  }

  protected async askToCall(conversationId: string): Promise<void> {
    try {
      const value = await firstValueFrom(this.callsApi.requestPermission(conversationId));
      this.permission.set({ conversationId, value });
      this.callPermission.set({
        conversationId,
        value,
        note: 'Asked. They can now call you on WhatsApp; their answer shows here.',
      });
    } catch (e: unknown) {
      this.callPermission.set({
        conversationId,
        value: null,
        note: this.problem(e, 'The request could not be sent.'),
      });
    }
  }

  // ---- Phone menu call: the workspace's number rings the customer straight into its IVR menu ----------------------------
  private readonly voiceChannelApi = inject(VoiceChannelService);
  protected readonly ivrCallBusy = signal(false);

  protected async callIntoMenu(contactId: string, name: string): Promise<void> {
    const ok = await this.dialogs.confirm({
      title: `Call ${name} into the phone menu?`,
      message:
        "The workspace's phone number rings them and plays the phone menu (IVR). Nobody from the team is on the line. A promotional number needs their marketing consent.",
      confirmText: 'Call now',
    });
    if (!ok) return;
    this.ivrCallBusy.set(true);
    try {
      await firstValueFrom(
        this.voiceChannelApi.placeCall(
          { contactId, useIvr: true, record: false },
          { skipHandleError: true },
        ),
      );
      this.toasts.success('Calling. The call shows in the call log.', 'Phone menu');
    } catch (e: unknown) {
      this.toasts.error(this.problem(e, 'The call could not be placed.'), 'Phone menu');
    } finally {
      this.ivrCallBusy.set(false);
    }
  }

  /** The AI agent calling this conversation's customer: the reason is optional, the server checks permission and hours. */
  protected readonly aiCall = signal<{
    conversationId: string;
    purpose: string;
    note: string;
    busy: boolean;
    /** whatsapp, or phone: the workspace's phone line (Exotel). */
    line?: 'whatsapp' | 'phone' | 'sip';
  } | null>(null);

  protected async placeAiCall(): Promise<void> {
    const current = this.aiCall();
    if (!current || current.busy) return;
    this.aiCall.set({ ...current, busy: true, note: '' });
    let note: string;
    try {
      const input = { purpose: current.purpose.trim() || null };
      if (current.line === 'phone' || current.line === 'sip') {
        await firstValueFrom(
          this.callsApi.startPhoneAi(current.conversationId, {
            ...input,
            line: current.line === 'sip' ? 'sip' : 'exotel',
          }),
        );
        note =
          'The AI agent is calling on the phone line. Its transcript appears on the call in the call log.';
      } else {
        await firstValueFrom(this.callsApi.startAi(current.conversationId, input));
        note =
          'Call placed: the customer’s WhatsApp is ringing. When it ends, the transcript is under Calls, WhatsApp calls, AI conversations.';
      }
    } catch (e: unknown) {
      note = this.problem(e, 'The AI call could not be placed.');
    }
    if (this.aiCall()?.conversationId === current.conversationId)
      this.aiCall.set({ ...current, busy: false, note });
  }

  private problem(e: unknown, fallback: string): string {
    return readApiError(e, fallback);
  }

  protected useSuggestion(text: string): void {
    this.draft.set(text);
    this.suggestions.set([]);
  }

  protected async send(): Promise<void> {
    const doc = this.attached();
    const text = this.draft().trim();
    if (!doc && !text) return;

    this.sending.set(true);
    try {
      if (doc) {
        await this.inbox.sendDocument(doc.id, text || undefined);
      } else {
        await this.inbox.sendText(text);
      }
      this.draft.set('');
      this.attached.set(null);
    } finally {
      this.sending.set(false);
    }
  }

  // ---- SMS replies: an approved DLT template, never free text -----------------------------------------------------

  private readonly sms = inject(SmsChannelService);
  private smsTemplatesLoaded = false;
  protected readonly smsTemplates = signal<SmsTemplateDto[]>([]);
  protected readonly smsTemplate = signal<SmsTemplateDto | null>(null);
  protected readonly smsValues = signal<Record<string, string>>({});
  protected readonly smsError = signal<string | null>(null);

  protected readonly smsPreview = computed(() => {
    const t = this.smsTemplate();
    return t ? previewSms(t, this.smsValues()) : '';
  });

  protected readonly smsReady = computed(() => {
    const t = this.smsTemplate();
    return !!t && smsVariablesComplete(t, this.smsValues());
  });

  /** The agent filter, when the inbox was opened for one agent's conversations. */
  protected readonly assignee = this.inbox.assignee;

  constructor() {
    if (this.mayQuote()) {
      firstValueFrom(this.photos.getAvailable())
        .then((available) => this.photosReadable.set(available === true))
        .catch(() => this.photosReadable.set(false));
    }

    // /inbox?assignee={userId}&name={userName}: one agent's queue, from Analytics' agent table.
    const query = inject(ActivatedRoute).snapshot.queryParamMap;
    const assigneeId = query.get('assignee');
    if (assigneeId)
      this.inbox.assignee.set({ id: assigneeId, name: query.get('name') ?? 'one agent' });

    // /inbox?conversation={id}: straight to one conversation, from a browser notification (M06-11).
    const conversationId = query.get('conversation');
    if (conversationId) this.inbox.select(conversationId);

    // Templates are fetched the first time an SMS conversation is opened, not for every inbox visit.
    effect(() => {
      if (!this.selected()?.sms || this.smsTemplatesLoaded) return;
      this.smsTemplatesLoaded = true;
      untracked(() => {
        firstValueFrom(this.sms.getTemplates())
          .then((all) => this.smsTemplates.set(sendableSmsTemplates(all)))
          .catch(() => (this.smsTemplatesLoaded = false));
      });
    });
  }

  protected pickSmsTemplate(id: string): void {
    this.smsTemplate.set(this.smsTemplates().find((t) => t.id === id) ?? null);
    this.smsValues.set({});
  }

  protected smsValue(name: string): string {
    return Object.hasOwn(this.smsValues(), name) ? this.smsValues()[name] : '';
  }

  protected setSmsValue(name: string, value: string): void {
    this.smsValues.update((v) => ({ ...v, [name]: value }));
  }

  protected async sendSms(contactId: string | undefined): Promise<void> {
    const t = this.smsTemplate();
    if (!t || !contactId || !this.smsReady()) return;
    this.sending.set(true);
    this.smsError.set(null);
    try {
      await firstValueFrom(
        this.sms.send({ contactId, templateId: t.id, variables: this.smsValues() }),
      );
      this.smsTemplate.set(null);
      this.smsValues.set({});
      this.inbox.reload();
    } catch (e: unknown) {
      this.smsError.set(readApiError(e, 'The SMS could not be sent.'));
    } finally {
      this.sending.set(false);
    }
  }

  // ---- Payment requests (Razorpay) -----------------------------------------------------------------------------------

  private readonly paymentsApi = inject(PaymentService);
  protected readonly canRequestPayment = grantedPolicy(
    'AutoReach.Payments.Request',
    inject(PermissionService),
  );
  protected readonly paymentOpen = signal(false);
  protected readonly payAmount = signal('');
  protected readonly payDescription = signal('');
  protected readonly payError = signal<string | null>(null);

  protected openPayment(): void {
    this.payAmount.set('');
    this.payDescription.set('');
    this.payError.set(null);
    this.paymentOpen.set(true);
  }

  protected async requestPayment(conversationId: string): Promise<void> {
    const problem = amountProblem(this.payAmount());
    if (problem) {
      this.payError.set(problem);
      return;
    }
    if (!this.payDescription().trim()) {
      this.payError.set("Say what it's for, so the customer recognises it.");
      return;
    }

    this.sending.set(true);
    this.payError.set(null);
    try {
      await firstValueFrom(
        this.paymentsApi.create({
          conversationId,
          amount: Number(this.payAmount().trim().replace(/,/g, '')),
          description: this.payDescription().trim(),
        }),
      );
      this.paymentOpen.set(false);
      this.inbox.reload();
    } catch (e: unknown) {
      this.payError.set(readApiError(e, 'The payment link could not be sent.'));
    } finally {
      this.sending.set(false);
    }
  }

  protected onPick(doc: PickedDocument): void {
    this.attached.set(doc);
    this.pickerOpen.set(false);
  }

  // ---- Rich sends (M06-6) ----------------------------------------------

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.sending.set(true);
    try {
      await this.inbox.sendMedia(file, this.draft().trim() || undefined);
      this.draft.set('');
    } finally {
      this.sending.set(false);
    }
  }

  /** The share-location dialog: a typed place (usually the business's address) or this device's position. */
  protected readonly locationOpen = signal(false);

  protected shareLocation(): void {
    this.locationOpen.set(true);
  }

  protected async sendLocation(location: SharedLocation): Promise<void> {
    this.locationOpen.set(false);
    this.sending.set(true);
    try {
      await this.inbox.sendLocation(
        location.latitude,
        location.longitude,
        location.name ?? (this.draft().trim() || 'Shared location'),
        location.address,
      );
      if (!location.name) this.draft.set('');
    } finally {
      this.sending.set(false);
    }
  }

  // Reply-button composer
  protected readonly buttonsOpen = signal(false);
  protected readonly btnBody = signal('');
  protected readonly btnFooter = signal('');
  protected readonly btnTitles = signal<string[]>(['', '', '']);

  protected openButtons(): void {
    this.btnBody.set(this.draft().trim());
    this.btnFooter.set('');
    this.btnTitles.set(['', '', '']);
    this.buttonsOpen.set(true);
  }

  protected setBtnTitle(i: number, value: string): void {
    this.btnTitles.update((t) => t.map((x, j) => (j === i ? value : x)));
  }

  protected async sendButtons(): Promise<void> {
    const titles = this.btnTitles()
      .map((t) => t.trim())
      .filter(Boolean);
    if (!this.btnBody().trim() || titles.length === 0) {
      this.toasts.warning('A message and at least one button are needed.', 'Buttons');
      return;
    }
    this.sending.set(true);
    try {
      await this.inbox.sendButtons(
        this.btnBody(),
        this.btnFooter() || undefined,
        titles.map((title) => ({ title })),
      );
      this.buttonsOpen.set(false);
      this.draft.set('');
    } finally {
      this.sending.set(false);
    }
  }
}
