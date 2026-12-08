import { ChangeDetectionStrategy, Component, OnInit, inject, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { firstValueFrom } from 'rxjs';

import { ConversationNoteService } from '@autoreach/api/messaging/conversation-note.service';
import type { ConversationNoteDto } from '@autoreach/api/messaging/models';
import { ArButton, ArState } from '@autoreach/ui';

/** Internal notes where a teammate @mentioned you, newest first; opening one jumps to its conversation. */
@Component({
  selector: 'ar-my-mentions',
  imports: [ArButton, DatePipe, ArState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './my-mentions.scss',
  template: `
    <div class="mm" role="dialog" aria-label="My mentions">
      <header class="mm__head">
        <strong>My &#64;mentions</strong>
        <button ar-button type="button" variant="ghost" (click)="closed.emit()">Close</button>
      </header>
      @if (loading() || failed()) {
        <ar-state [loading]="loading()" [error]="failed()" what="your mentions" (retry)="retry()" />
      } @else {
        <ul class="mm__list">
          @for (n of notes(); track n.id) {
            <li>
              <button type="button" class="mm__item" (click)="opened.emit(n.conversationId!)">
                <span class="mm__who">
                  <span translate="no">{{ n.authorName ?? 'A teammate' }}</span> ·
                  {{ n.creationTime | date: 'd MMM, HH:mm' }}
                </span>
                <span class="mm__body" translate="no">{{ n.body }}</span>
              </button>
            </li>
          } @empty {
            <li class="mm__empty">Nobody has mentioned you in a note yet.</li>
          }
        </ul>
        @if (more()) {
          <button ar-button type="button" variant="ghost" (click)="loadMore()">Show more</button>
        }
      }
    </div>
  `,
})
export class ArMyMentions implements OnInit {
  private readonly api = inject(ConversationNoteService);

  readonly opened = output<string>();
  readonly closed = output<void>();

  protected readonly notes = signal<ConversationNoteDto[]>([]);
  protected readonly loading = signal(true);
  protected readonly more = signal(false);
  /** The first page failed: shown as an error with Try again, not as "no mentions". */
  protected readonly failed = signal(false);
  private total = 0;

  async ngOnInit(): Promise<void> {
    this.failed.set(!(await this.fetch(0)));
    this.loading.set(false);
  }

  protected async retry(): Promise<void> {
    this.loading.set(true);
    this.failed.set(!(await this.fetch(0)));
    this.loading.set(false);
  }

  protected async loadMore(): Promise<void> {
    await this.fetch(this.notes().length);
  }

  /** False when the request failed (what is already shown stays). */
  private async fetch(skip: number): Promise<boolean> {
    let ok = true;
    try {
      const page = await firstValueFrom(
        this.api.getMyMentions({ skipCount: skip, maxResultCount: 20 }, { skipHandleError: true }),
      );
      this.total = page.totalCount ?? 0;
      this.notes.update((list) => [...list, ...(page.items ?? [])]);
    } catch {
      ok = false; // leave what is shown
    }
    this.more.set(this.notes().length < this.total);
    return ok;
  }
}
