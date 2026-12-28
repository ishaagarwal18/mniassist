import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { ArButton } from '@autoreach/ui/button';
import { ArDialog } from '@autoreach/ui/dialog';

/** The browser's built-in barcode reader (Chrome, Edge and Chrome on Android); Safari and Firefox do not have it yet. */
interface BarcodeReader {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
interface BarcodeReaderCtor {
  new (options?: { formats?: string[] }): BarcodeReader;
  getSupportedFormats?: () => Promise<string[]>;
}

/**
 * Reads a barcode or QR code with the device's camera (a phone's rear camera, or a laptop webcam) and hands the text back. Nothing is
 * uploaded. The camera is switched off when this closes. Where the browser cannot read barcodes, or the camera is blocked, it says so
 * and the person types the number or uses a handheld scanner instead.
 */
@Component({
  selector: 'ar-barcode-scanner',
  imports: [ArDialog, ArButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog
      title="Scan a barcode"
      width="min(560px, calc(100vw - 32px))"
      (dismiss)="closed.emit()"
    >
      <div class="bs">
        @if (error(); as e) {
          <p class="bs__error" role="alert">{{ e }}</p>
        } @else {
          <div class="bs__frame">
            <video #video class="bs__video" autoplay playsinline muted></video>
            <span class="bs__aim"></span>
            @if (!ready()) {
              <span class="bs__wait">Starting camera…</span>
            }
          </div>
          <p class="bs__hint">
            Hold the barcode inside the frame. It is read as soon as it is clear.
          </p>
        }
      </div>
      <div dialogActions>
        <button ar-button type="button" variant="ghost" (click)="closed.emit()">Cancel</button>
      </div>
    </ar-dialog>
  `,
  styleUrl: './barcode-scanner.scss',
})
export class ArBarcodeScanner implements OnDestroy {
  /** The text of the barcode that was read. */
  readonly scanned = output<string>();
  readonly closed = output<void>();

  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');
  protected readonly ready = signal(false);
  protected readonly error = signal<string | null>(null);
  private stream: MediaStream | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private gone = false;

  constructor() {
    afterNextRender(() => void this.start());
  }

  ngOnDestroy(): void {
    this.gone = true;
    this.stop();
  }

  private async start(): Promise<void> {
    const Reader = (window as unknown as { BarcodeDetector?: BarcodeReaderCtor }).BarcodeDetector;
    if (!Reader) {
      this.error.set(
        'This browser cannot read barcodes with the camera. Use Chrome or Edge, or type the number or use a handheld scanner.',
      );
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      this.error.set(
        'The camera needs a secure (https) page. Type the number or use a handheld scanner.',
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (this.gone) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      const el = this.video()?.nativeElement;
      if (!el) return;
      el.srcObject = stream;
      await el.play();
      this.ready.set(true);
      const reader = new Reader();
      const tick = async (): Promise<void> => {
        if (this.gone) return;
        try {
          const hit = await reader.detect(el);
          const code = hit.find((h) => h.rawValue?.trim())?.rawValue.trim();
          if (code) {
            this.stop();
            this.scanned.emit(code);
            return;
          }
        } catch {
          /* a frame that cannot be read is skipped */
        }
        this.timer = setTimeout(() => void tick(), 250);
      };
      void tick();
    } catch {
      this.error.set(
        'The camera could not be opened. Allow camera access for this site, or type the number or use a handheld scanner.',
      );
    }
  }

  private stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
}
