import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';

import { ArButton } from '@autoreach/ui';
import { CardFields } from './card-text';

export type CardTarget =
  'waId' | 'displayName' | 'designation' | 'companyName' | 'email' | 'website' | 'city' | 'state';

/** What the person confirmed, keyed by the contact field it goes into. */
export type CardMapping = Record<CardTarget, string>;

/** One field a card's value can go into, as shown in the review. */
export interface CardTargetDef {
  key: string;
  label: string;
}

const TARGETS: readonly CardTargetDef[] = [
  { key: 'waId', label: 'WhatsApp number' },
  { key: 'displayName', label: 'Name' },
  { key: 'designation', label: 'Designation' },
  { key: 'companyName', label: 'Company' },
  { key: 'email', label: 'Email' },
  { key: 'website', label: 'Website' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
];

/** The value each contact field starts with: the reader's best guess, which the person can change. */
export function initialMapping(fields: CardFields): CardMapping {
  return {
    waId: fields.phones[0] ?? '',
    displayName: fields.name,
    designation: fields.designation,
    companyName: fields.company,
    email: fields.email,
    website: fields.website,
    city: fields.city,
    state: fields.state,
  };
}

/** Everything on the card a field could take: what was recognised as a number, email or website, then every line. */
export function cardChoices(fields: CardFields, lines: readonly string[]): string[] {
  const picks = [...fields.phones, fields.email, fields.website, ...lines].filter(Boolean);
  return [...new Set(picks)];
}

/**
 * Shows what was read off a visiting card and lets the person decide which piece goes into which contact field, before anything
 * touches the form. Each field starts with the reader's guess; it can be corrected by hand or by picking the right line of the card.
 */
@Component({
  selector: 'ar-card-review',
  imports: [ArButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="cr" aria-labelledby="cr-title">
      <h2 id="cr-title" class="cr__title">Review what was read from the card</h2>
      <p class="cr__hint">
        @if (subject() === 'account') {
          Check each value, correct it, or pick the right line from the card text. Nothing is put in
          the account form until you choose Use these details.
        } @else {
          Check each value, correct it, or pick the right line from the card text. Nothing is added
          to the contact until you choose Add to contact.
        }
      </p>

      @if (hardToRead()) {
        <p class="cr__warn" role="alert">
          This photo was hard to read, so some values below may be wrong. A flat, well-lit, in-focus
          photo of the whole card gives a much better result.
        </p>
      }

      <div class="cr__body">
        <div class="cr__text">
          <h3 class="cr__sub">Text read from the card</h3>
          @if (lines().length === 0) {
            <p class="cr__empty">Nothing could be read.</p>
          } @else {
            <ol class="cr__lines">
              @for (l of lines(); track $index) {
                <li>{{ l }}</li>
              }
            </ol>
          }
        </div>

        <div class="cr__map">
          @for (t of targets(); track t.key) {
            <div class="cr__row">
              <label class="cr__label" [for]="'cr-' + t.key">{{ t.label }}</label>
              <input
                class="cr__input"
                [id]="'cr-' + t.key"
                [name]="'cr-' + t.key"
                [value]="mapping()[t.key]"
                (input)="set(t.key, $any($event.target).value)"
              />
              <select
                class="cr__pick"
                [attr.aria-label]="'Pick from card text for ' + t.label"
                (change)="pick(t.key, $event)"
              >
                <option value="" selected>Pick from card text</option>
                @for (c of choices(); track c) {
                  <option [value]="c">{{ c }}</option>
                }
              </select>
            </div>
          }
        </div>
      </div>

      <div class="cr__actions">
        <button
          ar-button
          type="button"
          variant="ghost"
          class="cr__discard"
          (click)="discard.emit()"
        >
          Discard
        </button>
        <button
          ar-button
          type="button"
          variant="primary"
          icon="check"
          class="cr__apply"
          (click)="confirm()"
        >
          @if (subject() === 'account') {
            Use these details
          } @else {
            Add to contact
          }
        </button>
      </div>
    </section>
  `,
  styleUrl: './card-review.scss',
})
export class ArCardReview {
  readonly fields = input.required<CardFields>();
  readonly lines = input.required<readonly string[]>();
  /** The engine was unsure of most of the photo: say so, and what makes a better one. */
  readonly hardToRead = input(false);
  /** What the card is being read into. The contact form is the default; an account takes its own fields (see account-card.ts). */
  readonly subject = input<'contact' | 'account'>('contact');
  /** The fields to review, when not the contact's. */
  readonly targets = input<readonly CardTargetDef[]>(TARGETS);
  /** What each field starts with, when not the contact's guess from the card. */
  readonly initial = input<Record<string, string> | null>(null);

  readonly apply = output<CardMapping>();
  readonly discard = output<void>();

  protected readonly choices = computed(() => cardChoices(this.fields(), this.lines()));
  protected readonly mapping = linkedSignal<Record<string, string>>(
    () => this.initial() ?? initialMapping(this.fields()),
  );

  /** The values as confirmed: for the contact form, keyed by contact field; for an account, by account field. */
  protected confirm(): void {
    this.apply.emit(this.mapping() as CardMapping);
  }

  protected set(key: string, value: string): void {
    this.mapping.update((m) => ({ ...m, [key]: value }));
  }

  protected pick(key: string, event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (select.value) this.set(key, select.value);
    select.value = '';
  }
}
