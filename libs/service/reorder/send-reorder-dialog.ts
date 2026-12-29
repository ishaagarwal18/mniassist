import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { PickerOption } from '@autoreach/core/services/pipeline.service';
import { ArContactPicker } from '@autoreach/communication';
import { ArButton, ArDialog } from '@autoreach/ui';
import { ArSendReorderLink } from './send-reorder-link';

/** The "send a re-order link" popup: choose the customer, then send and show the link. */
@Component({
  selector: 'ar-send-reorder-dialog',
  imports: [ArDialog, ArButton, ArContactPicker, ArSendReorderLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (sendTo(); as c) {
      <ar-send-reorder-link [contactId]="c.id" [contactName]="c.label" (closed)="closed.emit()" />
    } @else {
      <ar-dialog title="Send a re-order link" (dismiss)="closed.emit()">
        <div class="body">
          <p>
            The link is personal and works for {{ lifetimeDays() }} days. The customer confirms with
            a code sent to their WhatsApp before any prices show.
          </p>
          <ar-contact-picker (picked)="picked.set($event)" />
        </div>
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="closed.emit()">Cancel</button>
          <button ar-button type="button" variant="primary" [disabled]="!picked()" (click)="sendTo.set(picked())">
            Continue
          </button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    .body { display: grid; align-content: start; gap: 12px; min-height: min(260px, 40vh); }
    p { margin: 0; color: var(--ar-ink-500); font: 400 var(--ar-fs-sm)/1.5 var(--ar-font-sans); }
  `,
})
export class ArSendReorderDialog {
  readonly lifetimeDays = input(7);
  readonly closed = output<void>();
  protected readonly picked = signal<PickerOption | null>(null);
  protected readonly sendTo = signal<PickerOption | null>(null);
}
