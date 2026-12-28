import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

import { ArBarcodeScanner } from './barcode-scanner';
import { ArIcon } from './icon';

/**
 * A box for scanning: a handheld scanner types the code and presses Enter, and the camera button reads it with the device's camera.
 * Either way the code is reported once, and the box clears ready for the next scan.
 */
@Component({
  selector: 'ar-scan-box',
  imports: [ArBarcodeScanner, ArIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sb">
      <input
        #box
        class="ar-field__input"
        autocomplete="off"
        [attr.aria-label]="label()"
        [placeholder]="label()"
        (keydown.enter)="send(box.value); box.value = ''; $event.preventDefault()"
      />
      <button
        type="button"
        class="sb__cam"
        aria-label="Scan with the camera"
        title="Scan with the camera"
        (click)="scanning.set(true)"
      >
        <ar-icon name="camera" [size]="16" />
      </button>
    </div>
    @if (scanning()) {
      <ar-barcode-scanner
        (scanned)="scanning.set(false); send($event)"
        (closed)="scanning.set(false)"
      />
    }
  `,
  styleUrl: './scan-box.scss',
})
export class ArScanBox {
  readonly label = input('Scan a barcode');
  /** A barcode (or part number) was scanned or typed. */
  readonly code = output<string>();
  protected readonly scanning = signal(false);

  protected send(value: string): void {
    const v = value.trim();
    if (v) this.code.emit(v);
  }
}
