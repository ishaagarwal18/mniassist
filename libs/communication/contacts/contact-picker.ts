import { ArPhoneField } from '@autoreach/ui/phone-field';
import { phoneProblem } from '@autoreach/core/util/phone-countries';
import { withCountryCode } from './contact-form.logic';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';

import { PermissionService } from '@abp/ng.core';
import { firstValueFrom } from 'rxjs';

import { ContactLookup, PickerOption } from '@autoreach/core/services/contact-lookup.service';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { ContactService as ContactApi } from '@autoreach/api/contacts/contact.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArCardCamera } from './card-camera';
import { CARD_LANGUAGES, CardLanguage, recognizeCard } from './card-ocr';
import { ArCardReview, CardMapping } from './card-review';
import { CardFields, cardLines, parseCardText } from './card-text';

/**
 * Modern typeahead contact picker for enquiry and asset setup:
 * search directory by name, company, or WhatsApp number; choose with one click;
 * or quickly add a new contact without navigating away from the form.
 */
@Component({
  selector: 'ar-contact-picker',
  imports: [ArCardCamera, ArCardReview, ArPhoneField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (chosen(); as c) {
      <div class="cp__chosen">
        <div class="cp__chosen-content">
          <div class="cp__chosen-avatar" aria-hidden="true">
            {{ getInitials(c.label) }}
          </div>
          <div class="cp__chosen-meta">
            <span class="cp__chosen-name">{{ getContactName(c.label) }}</span>
            @if (getContactCompany(c.label); as comp) {
              <span class="cp__chosen-co">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <rect x="4" y="2" width="16" height="20" rx="2" ry="2"></rect>
                  <path d="M9 22v-4h6v4"></path>
                </svg>
                {{ comp }}
              </span>
            }
          </div>
        </div>
        <button type="button" class="cp__clear" (click)="clear()" title="Pick a different contact">
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
          Change
        </button>
      </div>
    } @else {
      <div class="cp__search-wrap">
        <svg
          class="cp__search-icon"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input
          class="ar-field__input cp__search-input"
          type="search"
          placeholder="Search contacts by name, company, or phone…"
          [value]="term()"
          (input)="onType($any($event.target).value)"
        />
        @if (searching()) {
          <div class="cp__spinner" aria-hidden="true"></div>
        }
      </div>

      <!-- At a stall: photograph or pick a visiting card and the contact is made and chosen for you. -->
      @if (canCreate() && !adding()) {
        <div class="cp__scan">
          <button
            type="button"
            class="cp__scan-btn"
            [disabled]="reading()"
            (click)="camera.set(true)"
          >
            {{ reading() ? 'Reading card… ' + ocrPercent() + '%' : 'Scan visiting card' }}
          </button>
          <label class="cp__scan-btn" [class.cp__scan-btn--off]="reading()">
            Use a saved image
            <input
              type="file"
              accept="image/*"
              hidden
              [disabled]="reading()"
              (change)="onCardFile($event)"
            />
          </label>
          <select
            class="cp__scan-lang"
            aria-label="Language on the card"
            (change)="ocrLanguage.set($any($event.target).value)"
          >
            @for (l of cardLanguages; track l.code) {
              <option [value]="l.code" [selected]="l.code === ocrLanguage()">{{ l.label }}</option>
            }
          </select>
        </div>
      }

      @if (review(); as r) {
        <ar-card-review
          [fields]="r.fields"
          [lines]="r.lines"
          [hardToRead]="r.hardToRead"
          (apply)="applyReview($event)"
          (discard)="review.set(null)"
        />
      }

      @if (results().length) {
        <ul class="cp__list">
          @for (r of results(); track r.id) {
            <li>
              <button type="button" class="cp__row" (click)="choose(r)">
                <div class="cp__row-avatar" aria-hidden="true">{{ getInitials(r.label) }}</div>
                <div class="cp__row-info">
                  <span class="cp__row-name">{{ getContactName(r.label) }}</span>
                  @if (getContactCompany(r.label); as comp) {
                    <span class="cp__row-co">{{ comp }}</span>
                  }
                </div>
                <span class="cp__row-select-pill">Select</span>
              </button>
            </li>
          }
        </ul>
      } @else if (term().trim().length > 1 && !searching()) {
        <div class="cp__empty">
          <p class="cp__none">No existing contact matches “{{ term() }}”.</p>
        </div>
      }

      <!-- Not in Contacts yet: add them here rather than leaving the form. -->
      @if (canCreate() && !adding() && term().trim().length > 1 && !searching()) {
        <button type="button" class="cp__add" (click)="startAdd()">
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Add “{{ term().trim() }}” as a new contact
        </button>
      }

      @if (adding()) {
        <div class="cp__new" role="group" aria-label="New contact">
          <div class="cp__new-head">
            <span class="cp__new-title">Quick Add New Contact</span>
            <span class="cp__new-sub">Creates directory entry and attaches immediately</span>
          </div>
          <input
            class="ar-field__input"
            type="text"
            placeholder="Contact Name *"
            maxlength="128"
            aria-label="New contact's name"
            [value]="newName()"
            (input)="newName.set($any($event.target).value)"
          />
          <ar-phone-field
            ariaLabel="New contact's WhatsApp number"
            [value]="newPhone()"
            (valueChange)="newPhone.set($event)"
          />
          <input
            class="ar-field__input"
            type="text"
            placeholder="Company Name (optional)"
            maxlength="256"
            aria-label="New contact's company"
            [value]="newCompany()"
            (input)="newCompany.set($any($event.target).value)"
          />
          @if (addError(); as e) {
            <p class="cp__err" role="alert">{{ e }}</p>
          }
          <div class="cp__new-actions">
            <button type="button" class="cp__btn-cancel" (click)="adding.set(false)">Cancel</button>
            <button type="button" class="cp__save" [disabled]="saving()" (click)="saveNew()">
              {{ saving() ? 'Adding…' : 'Add & Attach' }}
            </button>
          </div>
        </div>
      }
    }

    @if (camera()) {
      <ar-card-camera (captured)="onCaptured($event)" (closed)="camera.set(false)" />
    }
  `,
  styles: `
    :host {
      display: block;
      position: relative;
    }

    .cp__chosen {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ar-space-3);
      padding: var(--ar-space-2h) var(--ar-space-3h);
      border: 1px solid var(--ar-blue-200);
      background: var(--ar-blue-100);
      border-radius: 9px;
      transition: all 0.15s ease;
    }

    .cp__chosen-content {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2h);
      min-width: 0;
    }

    .cp__chosen-avatar {
      width: 32px;
      height: 32px;
      border-radius: var(--ar-radius-inset);
      background: var(--ar-blue-500);
      color: #ffffff;
      font-weight: 700;
      font-size: var(--ar-fs-xs);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .cp__chosen-meta {
      display: flex;
      flex-direction: column;
      gap: 1px;
      min-width: 0;
    }

    .cp__chosen-name {
      font-size: var(--ar-fs-md);
      font-weight: 700;
      color: var(--ar-ink-900);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .cp__chosen-co {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-1);
      font-size: var(--ar-fs-xs);
      color: var(--ar-ink-400);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .cp__clear {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-1);
      background: var(--ar-white);
      border: 1px solid var(--ar-line-300);
      padding: var(--ar-space-1h) var(--ar-space-2h);
      border-radius: var(--ar-radius-chip);
      cursor: pointer;
      font-size: var(--ar-fs-xs);
      font-weight: 600;
      color: var(--ar-blue-600);
      transition: all 0.12s ease;

      &:hover {
        background: var(--ar-blue-100);
        border-color: var(--ar-blue-200);
      }
    }

    /* Search Input Wrapper */
    .cp__search-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .cp__search-icon {
      position: absolute;
      left: 12px;
      color: var(--ar-ink-400);
      pointer-events: none;
    }

    .cp__search-input {
      padding-left: var(--ar-space-9) !important;
      padding-right: var(--ar-space-9) !important;
    }

    .cp__spinner {
      position: absolute;
      right: 12px;
      width: 14px;
      height: 14px;
      border: 2px solid var(--ar-line-200);
      border-top-color: var(--ar-blue-600);
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
    }

    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }

    /* Autocomplete Dropdown List */
    .cp__list {
      list-style: none;
      margin: var(--ar-space-1h) 0 0;
      padding: var(--ar-space-1h);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      max-height: 220px;
      overflow-y: auto;
      background: var(--ar-white);
      box-shadow:
        0 10px 25px -5px rgba(16, 27, 48, 0.1),
        0 8px 10px -6px rgba(16, 27, 48, 0.06);
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      z-index: 50;
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1);
    }

    .cp__row {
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
      transition: background 0.12s ease;

      &:hover {
        background: var(--ar-bg-100);
      }
    }

    .cp__row-avatar {
      width: 28px;
      height: 28px;
      border-radius: var(--ar-radius-chip);
      background: var(--ar-blue-100);
      color: var(--ar-blue-600);
      font-size: var(--ar-fs-xs);
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .cp__row-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 1px;
      min-width: 0;
    }

    .cp__row-name {
      font-size: var(--ar-fs-sm);
      font-weight: 600;
      color: var(--ar-ink-900);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .cp__row-co {
      font-size: var(--ar-fs-xs);
      color: var(--ar-ink-400);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .cp__row-select-pill {
      font-size: var(--ar-fs-xs);
      font-weight: 600;
      color: var(--ar-blue-600);
      background: var(--ar-blue-100);
      padding: var(--ar-space-0h) var(--ar-space-2);
      border-radius: 5px;
      opacity: 0;
      transition: opacity 0.12s ease;
    }

    .cp__row:hover .cp__row-select-pill,
    .cp__row:focus-visible .cp__row-select-pill {
      opacity: 1;
    }
    /* Touch screens have no hover, so the "Select" hint is always shown there. */
    @media (hover: none) {
      .cp__row-select-pill {
        opacity: 1;
      }
    }

    /* Empty and Add States */
    .cp__empty {
      padding: var(--ar-space-2h) var(--ar-space-3);
      background: var(--ar-bg-50);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-inset);
      margin-top: var(--ar-space-1h);
    }

    .cp__none {
      margin: 0;
      font-size: var(--ar-fs-sm);
      color: var(--ar-ink-400);
    }

    .cp__add {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-1h);
      margin-top: var(--ar-space-2);
      padding: var(--ar-space-1h) var(--ar-space-2h);
      border: 1px dashed var(--ar-blue-200);
      border-radius: var(--ar-radius-control);
      background: var(--ar-blue-100);
      cursor: pointer;
      font-size: var(--ar-fs-sm);
      font-weight: 600;
      color: var(--ar-blue-600);
      transition: all 0.15s ease;

      &:hover {
        background: var(--ar-blue-100);
        border-color: var(--ar-blue-200);
      }
    }

    /* Quick Add Drawer Box */
    .cp__new {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
      margin-top: var(--ar-space-2h);
      padding: var(--ar-space-3h);
      border: 1px solid var(--ar-blue-200);
      border-radius: var(--ar-radius-card);
      background: var(--ar-bg-50);
    }

    .cp__new-head {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-0h);
      margin-bottom: var(--ar-space-1);
    }

    .cp__new-title {
      font-size: var(--ar-fs-sm);
      font-weight: 700;
      color: var(--ar-ink-900);
    }

    .cp__new-sub {
      font-size: var(--ar-fs-xs);
      color: var(--ar-ink-400);
    }

    .cp__new-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--ar-space-2h);
      align-items: center;
      margin-top: var(--ar-space-1);
    }

    .cp__btn-cancel {
      background: transparent;
      border: none;
      color: var(--ar-ink-400);
      font-size: var(--ar-fs-sm);
      font-weight: 500;
      cursor: pointer;
      padding: var(--ar-space-1) var(--ar-space-2);

      &:hover {
        color: var(--ar-ink-900);
      }
    }

    .cp__save {
      padding: var(--ar-space-1h) var(--ar-space-3h);
      border: 0;
      border-radius: var(--ar-radius-control);
      background: var(--ar-blue-500);
      color: #ffffff;
      cursor: pointer;
      font-size: var(--ar-fs-sm);
      font-weight: 600;
      box-shadow: 0 1px 3px rgba(37, 99, 235, 0.2);
      transition: all 0.12s ease;

      &:hover:not(:disabled) {
        background: var(--ar-blue-600);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .cp__scan {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-2);
      margin-top: var(--ar-space-2);
    }

    .cp__scan-btn {
      padding: var(--ar-space-1h) var(--ar-space-3);
      border: 1px dashed var(--ar-blue-200);
      border-radius: var(--ar-radius-control);
      background: var(--ar-blue-100);
      color: var(--ar-blue-600);
      font-size: var(--ar-fs-sm);
      font-weight: 600;
      cursor: pointer;

      &:disabled,
      &.cp__scan-btn--off {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .cp__scan-lang {
      padding: var(--ar-space-1h) var(--ar-space-2);
      border: 1px solid var(--ar-line-300);
      border-radius: var(--ar-radius-control);
      font-size: var(--ar-fs-sm);
      background: var(--ar-white);
    }

    .cp__err {
      margin: 0;
      font-size: var(--ar-fs-xs);
      color: var(--ar-red-600);
      font-weight: 500;
    }
  `,
})
export class ArContactPicker {
  private readonly store = inject(ContactLookup);
  private readonly contacts = inject(ContactApi);
  private readonly permissions = inject(PermissionService);
  private readonly toasts = inject(ToastService);

  protected readonly camera = signal(false);
  protected readonly reading = signal(false);
  /** The free, in-browser scan: the language on the card, how far the read is (0 to 100), and the read waiting to be confirmed. */
  protected readonly cardLanguages = CARD_LANGUAGES;
  protected readonly ocrLanguage = signal<CardLanguage>('eng');
  protected readonly ocrPercent = signal(0);
  protected readonly review = signal<{
    fields: CardFields;
    lines: string[];
    hardToRead: boolean;
  } | null>(null);
  /** What a scanned card gave beyond name, number and company: kept for the contact when it is saved from the form. */
  private extra: {
    designation?: string;
    emailAddress?: string;
    city?: string;
    state?: string;
    website?: string;
  } = {};

  /** Offer to add someone who isn't in Contacts yet. */
  protected readonly canCreate = grantedPolicy('AutoReach.Contacts.Create', this.permissions);
  protected readonly adding = signal(false);
  protected readonly saving = signal(false);
  protected readonly addError = signal<string | null>(null);
  protected readonly newName = signal('');
  protected readonly newPhone = signal('');
  protected readonly newCompany = signal('');

  /** Helpers for parsing contact labels */
  protected getContactName(label: string): string {
    const parts = label.split(/ — | · /);
    return parts[0] || label;
  }

  protected getContactCompany(label: string): string | null {
    const parts = label.split(/ — | · /);
    return parts.length > 1 ? parts.slice(1).join(' — ') : null;
  }

  protected getInitials(label: string): string {
    const name = this.getContactName(label).trim();
    if (!name) return '—';
    const parts = name.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /** What was typed goes where it fits: digits are the number, anything else the name. */
  protected startAdd(): void {
    const typed = this.term().trim();
    const digits = typed.replace(/[^\d]/g, '');
    const looksLikePhone =
      digits.length >= 8 && digits.length >= typed.replace(/\s/g, '').length - 2;
    this.newName.set(looksLikePhone ? '' : typed);
    this.newPhone.set(looksLikePhone ? withCountryCode(digits) : '');
    this.newCompany.set('');
    this.extra = {};
    this.addError.set(null);
    this.adding.set(true);
  }

  protected async saveNew(): Promise<void> {
    const waId = this.newPhone().replace(/[^\d]/g, '');
    if (!waId) {
      this.addError.set('Enter the WhatsApp number.');
      return;
    }
    // The length its country allows: the country is the one chosen beside the number.
    const phoneIssue = phoneProblem(waId);
    if (phoneIssue) {
      this.addError.set(phoneIssue);
      return;
    }
    if (!this.newName().trim()) {
      this.addError.set('Enter their name.');
      return;
    }
    this.saving.set(true);
    this.addError.set(null);
    try {
      await this.createAndChoose(waId, this.newName().trim(), this.newCompany().trim());
      this.adding.set(false);
    } catch (e: unknown) {
      this.addError.set(readApiError(e, 'The contact could not be added.'));
    } finally {
      this.saving.set(false);
    }
  }

  /** Creates the contact and chooses it; a number already in Contacts chooses that person instead. */
  private async createAndChoose(waId: string, name: string, company: string): Promise<void> {
    try {
      const created = await firstValueFrom(
        this.contacts.create({
          waId,
          displayName: name,
          companyName: company || undefined,
          designation: this.extra.designation,
          emailAddress: this.extra.emailAddress,
          city: this.extra.city,
          state: this.extra.state,
          attributes: this.extra.website ? { website: this.extra.website } : undefined,
        }),
      );
      this.choose({
        id: created.id!,
        label: [created.displayName ?? waId, created.companyName].filter((x) => !!x).join(' — '),
      });
    } catch (e: unknown) {
      const existing = (await this.store.search(waId).catch(() => [])).find(Boolean);
      if (!existing) throw e;
      this.toasts.info(
        'This number is already in Contacts, so that contact was chosen.',
        'Contact',
      );
      this.choose(existing);
    }
  }

  protected onCaptured(file: File): void {
    this.camera.set(false);
    void this.scan(file);
  }

  protected onCardFile(event: Event): void {
    const el = event.target as HTMLInputElement;
    const file = el.files?.[0];
    el.value = '';
    if (file) void this.scan(file);
  }

  /** Reads the card in the browser (free, nothing is uploaded), then asks the person to confirm what was read. */
  private async scan(file: File): Promise<void> {
    if (!file.type.startsWith('image/')) {
      this.toasts.warning('Choose a photo of the card (JPEG or PNG).', 'Visiting card');
      return;
    }
    this.reading.set(true);
    this.ocrPercent.set(0);
    try {
      const read = await recognizeCard(file, this.ocrLanguage(), (f) =>
        this.ocrPercent.set(Math.round(f * 100)),
      );
      const lines = cardLines(read.text);
      if (lines.length === 0) {
        // Nothing readable: do not stop at an error, open the form so the details can be typed in.
        this.extra = {};
        this.newName.set('');
        this.newPhone.set('');
        this.newCompany.set('');
        this.addError.set(
          'Nothing could be read from that photo (hold the card flat, close, well lit and in focus). Type the details instead.',
        );
        this.adding.set(true);
        return;
      }
      this.review.set({
        fields: parseCardText(read.text, [read.sparse], read.reliable),
        lines,
        hardToRead: read.confidence < 60,
      });
    } catch {
      this.toasts.error(
        'The free scan could not read that photo. Please try again.',
        'Visiting card',
      );
    } finally {
      this.reading.set(false);
    }
  }

  /** The person confirmed the card: make the contact and choose it, or open the form filled in if the name or number is not right. */
  protected async applyReview(m: CardMapping): Promise<void> {
    this.review.set(null);
    const name = m.displayName.trim();
    const company = m.companyName.trim();
    const waId = withCountryCode(toWaId(m.waId));
    this.extra = {
      designation: m.designation.trim() || undefined,
      emailAddress: m.email.trim() || undefined,
      city: m.city.trim() || undefined,
      state: m.state.trim() || undefined,
      website: m.website.trim() || undefined,
    };
    this.addError.set(null);
    if (name && waId && !phoneProblem(waId)) {
      this.saving.set(true);
      try {
        await this.createAndChoose(waId, name, company);
        this.toasts.success(`${name} was added from the card and chosen.`, 'Visiting card');
        return;
      } catch (e: unknown) {
        this.addError.set(readApiError(e, 'The contact could not be added.'));
      } finally {
        this.saving.set(false);
      }
    } else {
      this.addError.set(
        `${!name ? 'No name' : 'No valid phone number'} was confirmed. Fill it in to add the contact.`,
      );
    }
    this.newName.set(name);
    this.newPhone.set(waId);
    this.newCompany.set(company);
    this.adding.set(true);
  }

  readonly picked = output<PickerOption | null>();
  /** A contact already chosen when the picker opens (e.g. the customer a page was opened for). */
  readonly initial = input<PickerOption | null>(null);
  /** Pick one after another (an audience's people): each pick is emitted and the search clears. */
  readonly multiple = input(false);

  protected readonly term = signal('');
  protected readonly results = signal<PickerOption[]>([]);
  protected readonly chosen = signal<PickerOption | null>(null);
  protected readonly searching = signal(false);

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    effect(() => {
      const first = this.initial();
      if (first) untracked(() => this.chosen.set(first));
    });
  }

  protected onType(value: string): void {
    this.term.set(value);
    clearTimeout(this.timer);
    if (value.trim().length < 2) {
      this.results.set([]);
      return;
    }
    this.searching.set(true);
    this.timer = setTimeout(async () => {
      try {
        this.results.set(await this.store.search(value));
      } finally {
        this.searching.set(false);
      }
    }, 250);
  }

  protected choose(option: PickerOption): void {
    if (this.multiple()) {
      this.results.set([]);
      this.term.set('');
      this.picked.emit(option);
      return;
    }
    this.chosen.set(option);
    this.results.set([]);
    this.term.set('');
    this.picked.emit(option);
  }

  protected clear(): void {
    this.chosen.set(null);
    this.picked.emit(null);
  }
}

/** Digits only; a bare 10-digit Indian mobile number gets the 91 country code. */
function toWaId(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  return /^[6-9]\d{9}$/.test(digits) ? `91${digits}` : digits;
}
