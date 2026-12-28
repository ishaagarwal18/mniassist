import { grantedPolicy } from '@autoreach/core/auth/permission';
import { PermissionService } from '@abp/ng.core';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ConversationLabelService } from '@autoreach/api/messaging/conversation-label.service';
import { InboxService as InboxApi } from '@autoreach/api/messaging/inbox.service';
import type { ConversationLabelDto } from '@autoreach/api/messaging/models';

const inFlightSaves = new Map<string, Promise<void>>();

/** Adds or removes one id, keeping the rest in order. */
export function toggleId(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}

/** The labels on one conversation, shown as coloured chips, with a menu to add or remove them (saved at once). */
@Component({
  selector: 'ar-conversation-label-picker',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './conversation-label-picker.scss',
  host: {
    '(document:click)': 'onDocClick($event)',
    '(document:keydown.escape)': 'open.set(false)',
  },
  template: `
    <span class="clp">
      @for (l of applied(); track l.id) {
        <span class="clp__chip" translate="no">
          <span class="clp__dot" [style.background]="l.colourHex"></span>{{ l.name }}
        </span>
      }
      <button
        type="button"
        class="clp__add"
        [attr.aria-expanded]="open()"
        [attr.aria-busy]="busy()"
        (click)="toggleMenu()"
      >
        {{ applied().length ? 'Labels' : '+ Label' }}
      </button>
      @if (open()) {
        <span class="clp__menu" role="menu">
          @for (l of all(); track l.id) {
            <label
              class="clp__option"
              role="menuitemcheckbox"
              [attr.aria-checked]="selected().includes(l.id!)"
            >
              <input
                type="checkbox"
                [checked]="selected().includes(l.id!)"
                (change)="toggle(l.id!)"
              />
              <span class="clp__dot" [style.background]="l.colourHex"></span>
              <span translate="no">{{ l.name }}</span>
            </label>
          } @empty {
            <span class="clp__empty">
              No labels yet.
              @if (canManageLabels()) {
                <a routerLink="/settings/labels">Create some</a>.
              }
            </span>
          }
        </span>
      }
    </span>
  `,
})
export class ArConversationLabelPicker {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly permissionGate = inject(PermissionService);
  protected readonly canManageLabels = grantedPolicy(
    'AutoReach.Inbox.ManageLabels',
    this.permissionGate,
  );
  private readonly labels = inject(ConversationLabelService);
  private readonly inbox = inject(InboxApi);
  private readonly toasts = inject(ToastService);

  readonly conversationId = input.required<string>();

  protected readonly all = signal<ConversationLabelDto[]>([]);
  protected readonly selected = signal<string[]>([]);
  protected readonly open = signal(false);
  protected readonly busy = signal(false);

  private syncGen = 0;
  private pendingSaves = 0;
  private lastConversationId: string | null = null;

  protected readonly applied = computed(() =>
    this.all().filter((l) => l.id && this.selected().includes(l.id)),
  );

  constructor() {
    void this.loadAll();
    effect(() => {
      const id = this.conversationId();
      untracked(() => void this.loadApplied(id));
    });
  }

  protected onDocClick(event: Event): void {
    if (this.open() && !this.host.contains(event.target as Node | null)) {
      this.open.set(false);
    }
  }

  protected toggleMenu(): void {
    const next = !this.open();
    this.open.set(next);
    if (next && !this.all().length) {
      void this.loadAll();
    }
  }

  private async loadAll(): Promise<void> {
    try {
      const p = await firstValueFrom(
        this.labels.getList(
          { skipCount: 0, maxResultCount: 200, sorting: 'name' },
          { skipHandleError: true },
        ),
      );
      this.all.set(p.items ?? []);
    } catch {
      if (!this.all().length) this.all.set([]);
    }
  }

  private async loadApplied(conversationId: string): Promise<void> {
    const switched = conversationId !== this.lastConversationId;
    this.lastConversationId = conversationId;
    if (switched) {
      this.open.set(false);
      this.selected.set([]);
    }
    const gen = ++this.syncGen;
    try {
      const pending = inFlightSaves.get(conversationId);
      if (pending) await pending;
      if (gen !== this.syncGen || conversationId !== this.conversationId()) return;
      const ctx = await firstValueFrom(
        this.inbox.getContext(conversationId, { skipHandleError: true }),
      );
      // Do not overwrite labels the user already toggled while getContext was in flight.
      if (gen !== this.syncGen || conversationId !== this.conversationId()) return;
      const applied = (ctx.labels ?? []).filter((l) => !!l.id);
      this.selected.set(applied.map((l) => l.id!));
      if (applied.length && !this.all().length) {
        this.all.set(applied);
      }
    } catch {
      // Keep the current selection instead of wiping it on transient load errors.
    }
  }

  protected toggle(id: string): void {
    const conversationId = this.conversationId();
    this.syncGen++;
    const next = toggleId(this.selected(), id);
    this.selected.set(next);
    this.pendingSaves++;
    this.busy.set(true);

    const prev = inFlightSaves.get(conversationId) ?? Promise.resolve();
    const run = prev
      .catch(() => undefined)
      .then(async () => {
        const labelIds = this.conversationId() === conversationId ? this.selected() : next;
        try {
          await firstValueFrom(
            this.labels.setForConversation(
              conversationId,
              { labelIds },
              { skipHandleError: true },
            ),
          );
        } catch (e: unknown) {
          if (this.conversationId() === conversationId) {
            this.selected.set(toggleId(this.selected(), id));
          }
          this.toasts.error(readApiError(e, 'The labels could not be saved.'), 'Inbox');
        } finally {
          if (inFlightSaves.get(conversationId) === run) {
            inFlightSaves.delete(conversationId);
          }
          this.pendingSaves = Math.max(0, this.pendingSaves - 1);
          this.busy.set(this.pendingSaves > 0);
        }
      });

    inFlightSaves.set(conversationId, run);
  }
}
