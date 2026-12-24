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

/**
 * Takes a photo of a visiting card with the device's camera (the laptop webcam, or a phone's rear camera) and hands it back as
 * an image file. Nothing is uploaded here: the host reads the card from the file. The camera is switched off when this closes.
 */
@Component({
  selector: 'ar-card-camera',
  imports: [ArDialog, ArButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog
      title="Scan visiting card"
      width="min(640px, calc(100vw - 32px))"
      (dismiss)="closed.emit()"
    >
      <div class="cam">
        @if (error(); as e) {
          <p class="cam__error" role="alert">{{ e }}</p>
        } @else {
          <div class="cam__frame">
            <video #video class="cam__video" autoplay playsinline muted></video>
            @if (!ready()) {
              <span class="cam__wait">Starting camera…</span>
            }
          </div>
          <p class="cam__hint">
            Hold the card flat inside the frame, well lit and in focus, then take the photo.
          </p>
        }
      </div>
      <div dialogActions class="cam__actions">
        <button ar-button type="button" variant="ghost" (click)="closed.emit()">Cancel</button>
        <button
          ar-button
          type="button"
          variant="primary"
          icon="camera"
          [disabled]="!ready()"
          (click)="snap()"
        >
          Take photo
        </button>
      </div>
    </ar-dialog>
  `,
  styleUrl: './card-camera.scss',
})
export class ArCardCamera implements OnDestroy {
  /** The photo, as a JPEG file. */
  readonly captured = output<File>();
  readonly closed = output<void>();

  protected readonly ready = signal(false);
  protected readonly error = signal<string | null>(null);

  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');
  private stream: MediaStream | null = null;
  private gone = false;

  constructor() {
    afterNextRender(() => void this.start());
  }

  ngOnDestroy(): void {
    this.gone = true;
    this.stop();
  }

  private async start(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.error.set(
        'This browser cannot open the camera here (it needs https). Choose a saved image instead.',
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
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
    } catch (e: unknown) {
      const name = e instanceof DOMException ? e.name : '';
      this.error.set(
        name === 'NotAllowedError'
          ? 'Camera access was blocked. Allow the camera for this site in the browser, or choose a saved image instead.'
          : name === 'NotFoundError'
            ? 'No camera was found on this device. Choose a saved image instead.'
            : 'The camera could not be started (is another app using it?). Choose a saved image instead.',
      );
    }
  }

  protected snap(): void {
    const el = this.video()?.nativeElement;
    if (!el || !el.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = el.videoWidth;
    canvas.height = el.videoHeight;
    canvas.getContext('2d')!.drawImage(el, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          this.error.set('The photo could not be taken. Try again.');
          return;
        }
        this.stop();
        this.captured.emit(new File([blob], 'visiting-card.jpg', { type: 'image/jpeg' }));
      },
      'image/jpeg',
      0.92,
    );
  }

  private stop(): void {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.ready.set(false);
  }
}
