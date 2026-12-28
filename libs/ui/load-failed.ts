import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * A one-line notice for a small panel or card whose data could not be loaded, with Try again. It is what `ar-state` is for a whole
 * list, but compact enough to sit above a card's own content without hiding the buttons that belong to it.
 *
 *   @if (loadError(); as e) { <ar-load-failed [message]="e" (retry)="load()" /> }
 */
@Component({
  selector: 'ar-load-failed',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="lf" role="alert">
      <span class="lf__msg">{{ message() }}</span>
      <button type="button" class="lf__retry" (click)="retry.emit()">Try again</button>
    </div>
  `,
  styles: `
    .lf {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ar-space-3);
      margin: var(--ar-space-2) 0;
      padding: var(--ar-space-2) var(--ar-space-3);
      background: var(--ar-red-100);
      border: 1px solid var(--ar-red-200);
      border-radius: var(--ar-radius-inset);
      color: var(--ar-red-600);
      font-size: var(--ar-fs-sm);
    }
    .lf__retry {
      flex: none;
      padding: var(--ar-space-1) var(--ar-space-3);
      border: 1px solid var(--ar-red-200);
      border-radius: var(--ar-radius-inset);
      background: var(--ar-white);
      color: var(--ar-red-600);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
  `,
})
export class ArLoadFailed {
  readonly message = input.required<string>();
  readonly retry = output<void>();
}
