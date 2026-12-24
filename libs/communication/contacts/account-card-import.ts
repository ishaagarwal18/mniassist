import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { BusinessCardService } from '@autoreach/api/contacts';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { shrinkImage } from '@autoreach/core/util/image';
import { ArIcon } from '@autoreach/ui/icon';
import type { AccountDraft } from './account-form.logic';
import {
  ACCOUNT_CARD_TARGETS,
  accountInitialMapping,
  accountValuesFromAiCard,
  accountValuesFromMapping,
} from './account-card';
import { CARD_LANGUAGES, CardLanguage, recognizeCard } from './card-ocr';
import { ArCardReview, CardMapping } from './card-review';
import { CardFields, cardLines, parseCardText } from './card-text';

/** What reading a card puts in the account form, and where it came from. */
export interface AccountCardFill {
  values: Partial<AccountDraft>;
  source: string;
}

/**
 * Add an account from a visiting card: a photo is read (by the AI service, or free in the browser), the company's details are shown for
 * the person to check, and only then do they go into the account form. The person on the card is kept in the account's notes.
 */
@Component({
  selector: 'ar-account-card-import',
  imports: [ArIcon, ArCardReview],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="aci" aria-label="Add from a visiting card">
      <div class="aci__head">
        <span class="aci__icon"><ar-icon name="sparkle" [size]="18" /></span>
        <div>
          <h2 class="aci__title">Add from a visiting card</h2>
          <p class="aci__desc">
            Take or choose a photo of a card and the company's name, address, PIN code, website and
            GSTIN are filled in for you to check. The person on the card is kept in the notes.
          </p>
        </div>
      </div>

      <div class="aci__actions">
        <label class="aci__btn" [class.aci__btn--busy]="reading() === 'ai'">
          <ar-icon name="camera" [size]="16" />
          <span>{{ reading() === 'ai' ? 'Scanning card via AI…' : 'Scan visiting card' }}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/*"
            capture="environment"
            [disabled]="!!reading() || disabled()"
            (change)="readCard($event)"
          />
        </label>

        <label
          class="aci__btn"
          [class.aci__btn--busy]="reading() === 'ocr'"
          title="Reads the card on your own device with free text recognition. Nothing is uploaded."
        >
          <ar-icon name="camera" [size]="16" />
          <span>{{ reading() === 'ocr' ? 'Reading card…' : 'Scan card (free)' }}</span>
          @if (reading() === 'ocr') {
            <span class="aci__percent">{{ percent() }}%</span>
          }
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/*"
            capture="environment"
            [disabled]="!!reading() || disabled()"
            (change)="readCardFree($event)"
          />
        </label>

        <label class="aci__lang">
          <span>Card language</span>
          <select
            [disabled]="!!reading() || disabled()"
            [value]="language()"
            (change)="language.set($any($event.target).value)"
          >
            @for (l of languages; track l.code) {
              <option [value]="l.code" [selected]="l.code === language()">{{ l.label }}</option>
            }
          </select>
        </label>
      </div>

      @if (review(); as r) {
        <ar-card-review
          subject="account"
          [targets]="targets"
          [initial]="r.initial"
          [fields]="r.fields"
          [lines]="r.lines"
          [hardToRead]="r.hardToRead"
          (apply)="applyReview($event)"
          (discard)="review.set(null)"
        />
      }
    </section>
  `,
  styleUrl: './account-card-import.scss',
})
export class ArAccountCardImport {
  private readonly cards = inject(BusinessCardService);
  private readonly toast = inject(ToastService);

  /** The account's notes as they are now, so what the card says about the person is added after them. */
  readonly existingNotes = input('');
  readonly disabled = input(false);
  readonly fill = output<AccountCardFill>();

  // The two things that need a canvas and a text-recognition engine, as members so a test can stand in for them.
  protected recognise = recognizeCard;
  protected shrink = shrinkImage;

  protected readonly languages = CARD_LANGUAGES;
  protected readonly targets = ACCOUNT_CARD_TARGETS;
  protected readonly language = signal<CardLanguage>('eng');
  protected readonly percent = signal(0);
  protected readonly reading = signal<'ai' | 'ocr' | null>(null);
  protected readonly review = signal<{
    fields: CardFields;
    lines: string[];
    initial: Record<string, string>;
    hardToRead: boolean;
  } | null>(null);

  private pickedFile(event: Event): File | null {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = '';
    if (file && !file.type.startsWith('image/')) {
      this.toast.warning('Choose a photo of the card (JPEG or PNG).', 'Visiting card');
      return null;
    }

    return file;
  }

  /** The AI service reads the card; its company details go straight into the form, to be checked there. */
  protected async readCard(event: Event): Promise<void> {
    const file = this.pickedFile(event);
    if (!file) return;
    this.reading.set('ai');
    try {
      const { base64, mediaType } = await this.shrink(file);
      const card = await firstValueFrom(this.cards.read({ content: base64, mediaType }));
      const values = accountValuesFromAiCard(card, this.existingNotes());
      if (!Object.keys(values).length) {
        this.toast.warning('No details could be read from that photo.', 'Visiting card');
        return;
      }

      this.fill.emit({ values, source: 'visiting card photo' });
      if (card.note) this.toast.info(card.note, 'From the card');
    } catch (err: unknown) {
      this.toast.error(
        readApiError(err, 'Could not scan the visiting card. Please enter the details manually.'),
      );
    } finally {
      this.reading.set(null);
    }
  }

  /** Free text recognition in the browser: nothing leaves the device, and the person confirms every value before it is used. */
  protected async readCardFree(event: Event): Promise<void> {
    const file = this.pickedFile(event);
    if (!file) return;
    this.reading.set('ocr');
    this.percent.set(0);
    try {
      const read = await this.recognise(file, this.language(), (f) =>
        this.percent.set(Math.round(f * 100)),
      );
      const lines = cardLines(read.text);
      if (lines.length === 0) {
        this.toast.warning(
          'No details could be read from that photo. Try a sharper, well-lit photo, or enter them manually.',
          'Visiting card',
        );
        return;
      }

      const fields = parseCardText(read.text, [read.sparse], read.reliable);
      this.review.set({
        fields,
        lines,
        initial: accountInitialMapping(fields, lines),
        hardToRead: read.confidence < 60,
      });
    } catch {
      this.toast.error(
        'The free scan could not read that photo. Please try again, or enter the details manually.',
        'Visiting card',
      );
    } finally {
      this.reading.set(null);
    }
  }

  protected applyReview(mapping: CardMapping): void {
    this.fill.emit({
      values: accountValuesFromMapping(
        mapping as unknown as Record<string, string>,
        this.existingNotes(),
      ),
      source: 'visiting card photo (free scan)',
    });
    this.review.set(null);
  }
}
