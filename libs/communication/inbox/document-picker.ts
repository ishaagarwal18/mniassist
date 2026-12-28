import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { LibraryService } from '@autoreach/api/library';
import { ArDraggable, ArIcon, ArState } from '@autoreach/ui';

export interface PickedDocument {
  id: string;
  title: string;
}

interface Row {
  id: string;
  title: string;
  category?: string;
  sizeLabel: string;
  parts: string[];
  sendCount: number;
}

/**
 * The library-document picker for the inbox composer. A popover, not a route: the
 * agent is mid-reply and the conversation is the context. Ordered by how often each
 * document is actually sent, because "which datasheet do people ask for" is the
 * question that matters at this moment.
 */
@Component({
  selector: 'ar-document-picker',
  imports: [ArIcon, ArDraggable, ArState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dp__scrim" (click)="close.emit()"></div>
    <div class="dp" role="dialog" aria-label="Attach a document" arDraggable=".dp__head">
      <header class="dp__head">
        <ar-icon name="search" [size]="15" />
        <input
          class="dp__search"
          type="search"
          placeholder="Search the library…"
          autofocus
          [value]="query()"
          (input)="query.set($any($event.target).value)"
        />
        <button type="button" class="dp__x" aria-label="Close" (click)="close.emit()">×</button>
      </header>

      <ar-state [for]="resource" what="documents" />
      <ul class="dp__list">
        @for (d of results(); track d.id) {
          <li>
            <button type="button" class="dp__row" (click)="pick.emit({ id: d.id, title: d.title })">
              <ar-icon name="document" [size]="16" />
              <span class="dp__meta">
                <span class="dp__title">{{ d.title }}</span>
                <span class="dp__sub">
                  {{ d.sizeLabel }}
                  @if (d.parts.length) {
                    · {{ d.parts.join(', ') }}
                  }
                  · sent {{ d.sendCount }}×
                </span>
              </span>
            </button>
          </li>
        } @empty {
          @if (!resource.isLoading() && !resource.error()) {
            <li class="dp__none">
              {{
                query().trim()
                  ? 'Nothing matches “' + query() + '”.'
                  : 'No documents in the library yet.'
              }}
            </li>
          }
        }
      </ul>
    </div>
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      z-index: 30;
    }
    .dp__scrim {
      position: absolute;
      inset: 0;
    }
    .dp {
      position: absolute;
      left: 12px;
      bottom: 12px;
      width: min(420px, calc(100% - 24px));
      max-height: 340px;
      display: flex;
      flex-direction: column;
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      box-shadow: 0 12px 40px rgba(16, 20, 26, 0.16);
    }
    .dp__head {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      padding: var(--ar-space-2h) var(--ar-space-3);
      border-bottom: 1px solid var(--ar-line-200);
    }
    .dp__search {
      flex: 1;
      border: 0;
      outline: none;
      background: none;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .dp__search:focus-visible {
      border-radius: var(--ar-radius-control);
      box-shadow: var(--ar-focus-ring);
    }
    .dp__x {
      background: none;
      border: 0;
      font-size: var(--ar-fs-xl);
      line-height: 1;
      cursor: pointer;
      color: var(--ar-ink-400);
    }
    .dp__list {
      list-style: none;
      margin: 0;
      padding: var(--ar-space-1h);
      overflow-y: auto;
    }
    .dp__row {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2h);
      width: 100%;
      text-align: left;
      padding: var(--ar-space-2) var(--ar-space-2h);
      border: 0;
      border-radius: var(--ar-radius-control);
      background: none;
      cursor: pointer;
      color: var(--ar-ink-900);
    }
    .dp__row:hover {
      background: var(--ar-bg-50);
    }
    .dp__meta {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .dp__title {
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .dp__sub {
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-400);
    }
    .dp__none {
      padding: var(--ar-space-4h) var(--ar-space-3);
      text-align: center;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-400);
    }
  `,
})
export class ArDocumentPicker {
  private readonly api = inject(LibraryService);

  readonly pick = output<PickedDocument>();
  readonly close = output<void>();

  protected readonly query = signal('');

  protected readonly resource = rxResource({
    params: () => ({ q: this.query() }),
    stream: ({ params }) =>
      this.api.getList({ filter: params.q || undefined, skipCount: 0, maxResultCount: 100 }).pipe(
        map((page) =>
          (page.items ?? []).map((d): Row => {
            const kb = (d.sizeBytes ?? 0) / 1024;
            return {
              id: d.id!,
              title: d.title ?? '(untitled)',
              category: d.category ?? undefined,
              sizeLabel: kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`,
              parts: d.partNumbers ?? [],
              sendCount: d.sendCount ?? 0,
            };
          }),
        ),
      ),
    defaultValue: [] as Row[],
  });

  protected readonly results = computed<Row[]>(() => {
    const list = this.resource.error() ? [] : this.resource.value();
    const q = this.query().trim().toLowerCase();
    const filtered = q
      ? list.filter(
          (d) =>
            d.title.toLowerCase().includes(q) || d.parts.some((p) => p.toLowerCase().includes(q)),
        )
      : list;
    return [...filtered].sort((a, b) => b.sendCount - a.sendCount);
  });
}
