import { ArPhoneField } from '@autoreach/ui/phone-field';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { AssetTwinService } from '@autoreach/api/pipeline/asset-twin.service';

import {
  DiagnosisOutcome,
  MachineScanPublicService,
  PublicFaultAnswerDto,
  PublicMachineDto,
} from '@autoreach/api/support/machine-qr.service';
import { ArCaptcha } from '@autoreach/ui/captcha';
import { readSession, sessionKeyFor, writeSession } from '../reorder/reorder-logic';
import {
  looksLikeCode,
  mobileProblem,
  messageOf,
  problemOf,
  scanSessionKey,
  telLink,
  ticketStatusText,
  whatsAppLink,
} from './scan-logic';

type Step = 'loading' | 'unavailable' | 'busy' | 'page';

/** What the visitor is doing: reporting a breakdown, asking for service, or proving their number to see cover and tickets. */
type Task = 'breakdown' | 'service' | 'verify' | 'lookup' | null;

/**
 * The page a machine's QR sticker opens: no sign-in, no app shell, built for a phone on a slow connection. It names the machine and
 * the helpline. A breakdown or a service request is a name, a number and a line about the problem; a number on the machine's account
 * goes straight through, any other gets a WhatsApp code first. Proving a number on the account shows the cover and open tickets.
 */
@Component({
  selector: 'ar-machine-scan-page',
  imports: [DatePipe, ArCaptcha, ArPhoneField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './scan-page.html',
  styleUrl: './scan-page.scss',
})
export class ArMachineScanPage {
  private readonly api = inject(MachineScanPublicService);
  private readonly router = inject(Router);
  private readonly user = inject(CurrentUserService);
  private readonly twin = inject(AssetTwinService);
  protected readonly token = inject(ActivatedRoute).snapshot.paramMap.get('token') ?? '';

  protected readonly step = signal<Step>('loading');
  protected readonly machine = signal<PublicMachineDto | null>(null);
  protected readonly task = signal<Task>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly done = signal<string | null>(null);
  protected readonly reference = signal<string | null>(null);

  protected readonly name = signal('');
  protected readonly phone = signal('');
  protected readonly problem = signal('');
  protected readonly code = signal('');
  protected readonly website = signal('');

  // ---- look up an alarm code ----
  protected readonly Outcome = DiagnosisOutcome;
  protected readonly alarm = signal('');
  protected readonly photo = signal<string | null>(null);
  protected readonly answer = signal<PublicFaultAnswerDto | null>(null);
  /** The look-up the customer then asked an engineer about: its code and answer go on the ticket. */
  private diagnosisId: string | null = null;
  /** Set once a code has been sent for the current task: the form then asks for it. */
  protected readonly awaitingCode = signal(false);
  protected readonly captchaNeeded = signal(false);
  protected readonly captchaToken = signal<string | null>(null);

  private session: string | null = readSession(scanSessionKey(this.token));

  protected readonly call = computed(() => telLink(this.machine()?.helpline));
  protected readonly whatsApp = computed(() => {
    const m = this.machine();
    return whatsAppLink(
      m?.whatsAppNumber,
      m?.description
        ? `About ${m.description}${m.serialNumber ? ' (' + m.serialNumber + ')' : ''}`
        : undefined,
    );
  });
  protected readonly statusText = ticketStatusText;

  constructor() {
    void this.load();
  }

  /**
   * An engineer who is signed in and scans a sticker of their own workspace goes straight to the machine's field twin. Anyone else (a
   * customer, someone signed in to another workspace, a signed-in user without the twin permission) sees the public page as before.
   */
  private async openFieldTwin(): Promise<boolean> {
    if (!this.user.isAuthenticated()) return false;
    try {
      const found = await firstValueFrom(
        this.twin.getBySticker(this.token, { skipHandleError: true }),
      );
      if (!found.assetId) return false;
      await this.router.navigate(['/field/machine', found.assetId], { replaceUrl: true });
      return true;
    } catch {
      return false;
    }
  }

  private async load(): Promise<void> {
    if (await this.openFieldTwin()) return;
    try {
      const m = await firstValueFrom(this.api.get(this.token, this.session));
      this.machine.set(m);
      this.step.set('page');
    } catch (e) {
      const p = problemOf(e);
      this.step.set(p === 'busy' ? 'busy' : 'unavailable');
    }
  }

  protected open(task: Task): void {
    if (task !== 'breakdown') this.diagnosisId = null;
    if (task === 'lookup') {
      this.answer.set(null);
      this.alarm.set('');
      this.photo.set(null);
    }
    this.task.set(task);
    this.error.set(null);
    this.done.set(null);
    this.reference.set(null);
    this.awaitingCode.set(false);
    this.code.set('');
  }

  protected async submit(): Promise<void> {
    const task = this.task();
    if (!task || this.busy()) return;
    const mobileIssue = mobileProblem(this.phone());
    if (mobileIssue) {
      this.error.set(mobileIssue);
      return;
    }
    if (this.awaitingCode() && !looksLikeCode(this.code())) {
      this.error.set('Enter the 6-digit code from WhatsApp.');
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    try {
      if (this.awaitingCode()) {
        const verified = await firstValueFrom(
          this.api.verify(this.token, {
            phone: this.phone(),
            code: this.code(),
            captchaToken: this.captchaToken(),
          }),
        );
        this.keepSession(verified.session);
        this.awaitingCode.set(false);
        if (task === 'verify') {
          this.task.set(null);
          await this.load();
          if (!this.machine()?.verified) {
            this.done.set(
              "Thanks, your number is confirmed. It isn't on this machine's account, so cover and tickets stay private. You can still report a problem.",
            );
          }
          return;
        }
      }

      if (task === 'verify') {
        const sent = await firstValueFrom(
          this.api.sendCode(this.token, { phone: this.phone(), captchaToken: this.captchaToken() }),
        );
        this.awaitingCode.set(true);
        this.done.set(sent.message);
        return;
      }

      const result = await firstValueFrom(
        this.api.report(this.token, {
          name: this.name() || null,
          phone: this.phone(),
          description: this.problem() || null,
          isBreakdown: task === 'breakdown',
          session: this.session,
          website: this.website() || null,
          diagnosisId: this.diagnosisId,
        }),
      );
      if (result.needsCode) {
        this.awaitingCode.set(true);
        this.error.set(null);
        this.done.set(result.message);
        return;
      }
      this.task.set(null);
      this.reference.set(result.reference ?? null);
      this.done.set(
        result.message + (result.confirmed ? ' We have sent the reference to your WhatsApp.' : ''),
      );
    } catch (e) {
      const p = problemOf(e);
      if (p === 'captcha') this.captchaNeeded.set(true);
      if (p === 'revoked') {
        await this.load();
        return;
      }
      this.error.set(
        p === 'busy'
          ? 'Too many tries. Please wait a few minutes, or call the helpline.'
          : messageOf(e, 'That did not go through. Please try again, or call the helpline.'),
      );
    } finally {
      this.busy.set(false);
    }
  }

  protected async orderSpares(): Promise<void> {
    if (!this.session || this.busy()) return;
    this.busy.set(true);
    try {
      const link = await firstValueFrom(this.api.spares(this.token, this.session));
      writeSession(sessionKeyFor(link.token), link.session);
      await this.router.navigate(['/r', link.token]);
    } catch (e) {
      this.error.set(
        messageOf(e, 'The spares page could not be opened. Please call the helpline.'),
      );
    } finally {
      this.busy.set(false);
    }
  }

  /** A photo of the screen, read here into a data URL. Phones take large photos: anything over 5 MB is refused before sending. */
  protected pickPhoto(file: File | null): void {
    this.photo.set(null);
    this.error.set(null);
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      this.error.set('Send a JPEG, PNG or WebP photo.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.error.set(
        'That photo is over 5 MB. Take it again a little further away, or type the code.',
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => this.photo.set(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  }

  protected async lookup(): Promise<void> {
    if (this.busy()) return;
    const code = this.alarm().trim();
    if (!code && !this.photo()) {
      this.error.set('Type the code on the screen, or add a photo of it.');
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      this.answer.set(
        await firstValueFrom(
          this.api.lookup(this.token, {
            code: code || null,
            photoDataUrl: code ? null : this.photo(),
          }),
        ),
      );
    } catch (e) {
      this.error.set(
        problemOf(e) === 'busy'
          ? 'Too many look-ups. Please wait a little, or call the helpline.'
          : messageOf(e, 'The code could not be looked up. Please call the helpline.'),
      );
    } finally {
      this.busy.set(false);
    }
  }

  protected fixedIt(): void {
    this.task.set(null);
    this.done.set("Good to hear it's running. Scan the sticker again if the code comes back.");
  }

  /** "Send an engineer" after a look-up: the breakdown form, with the code and the answer kept for the ticket. */
  protected sendEngineer(): void {
    const a = this.answer();
    this.open('breakdown');
    this.diagnosisId = a?.diagnosisId ?? null;
    if (a?.code) this.problem.set(`Alarm ${a.code} on the screen.`);
  }

  protected signOut(): void {
    this.keepSession(null);
    void this.load();
  }

  private keepSession(session: string | null): void {
    this.session = session;
    writeSession(scanSessionKey(this.token), session);
  }
}
