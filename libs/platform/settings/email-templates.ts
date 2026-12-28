import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { rxResource } from '@angular/core/rxjs-interop';
import { PermissionService } from '@abp/ng.core';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { settled } from '@autoreach/core/util/resource';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { TextTemplateService } from '@autoreach/api/text-templates/text-template.service';
import type {
  EmailTemplateDto,
  EmailTemplateSummaryDto,
  EmailTemplateVariableDto,
} from '@autoreach/api/text-templates/models';
import { ArTemplateTabs } from '@autoreach/layout/template-tabs';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArBanner, ArButton, ArCard, ArChip, ArDialog, ArState } from '@autoreach/ui';
import { insertAt, variableSnippet } from './email-templates.logic';

const PREVIEW_DELAY_MS = 600;

/**
 * The platform's own emails — invitations, password resets, quotations to sign — and their
 * wording. A workspace edits its own copy; on the host this edits the default every
 * workspace without its own copy sends. The preview fills in sample values.
 */
@Component({
  selector: 'ar-email-templates',
  imports: [
    ArTopbar,
    ArTemplateTabs,
    ArCard,
    ArButton,
    ArChip,
    ArBanner,
    ArDialog,
    NgTemplateOutlet,
    ArState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isPage) {
      <ar-topbar
        help="The emails MNI Assist sends for you, such as invitations, password resets and quotations, in your own words."
        [title]="pageTitle()"
      >
        <button ar-button type="button" variant="ghost" (click)="close()">
          Back to Email templates
        </button>
      </ar-topbar>
      <div class="ar-form-page ar-scroll">
        <ng-container *ngTemplateOutlet="formsTpl" />
      </div>
    } @else {
      <ar-topbar
        title="Templates"
        subtitle="Email: the wording of invitations, password resets and quotation emails"
        help="Change what the platform's own emails say. The variables listed under each email, such as the workspace name, are filled in when it is sent. Keep the html.escape filter on anything a person typed, such as names. Restore default puts the original wording back."
      >
        @if (canEdit()) {
          <button ar-button type="button" variant="primary" icon="plus" (click)="goCreate()">
            New template
          </button>
        }
      </ar-topbar>
      <ar-template-tabs />

      <div class="et ar-scroll">
        <nav class="et__list" aria-label="Email templates">
          @for (t of templates(); track t.key) {
            <button
              type="button"
              class="et__item"
              [class.et__item--on]="t.key === selectedKey()"
              (click)="select(t.key)"
            >
              <span class="et__item-name">{{ t.displayName }}</span>
              <span class="et__item-desc">{{ t.description }}</span>
              @if (isCustom(t.key)) {
                <ar-chip tone="teal">Custom</ar-chip>
              } @else if (t.isCustomized) {
                <ar-chip tone="teal">Customised</ar-chip>
              } @else if (t.usesHostWording) {
                <ar-chip tone="neutral">Platform wording</ar-chip>
              }
            </button>
          }
        </nav>

        <div class="et__main">
          @if (error(); as e) {
            <ar-banner tone="bad">{{ e }}</ar-banner>
          }

          @if (template(); as t) {
            <ar-card [heading]="t.displayName">
              <p class="et__muted">{{ t.description }}</p>

              @if (t.hasSubject) {
                <label class="fld">
                  <span class="fld__k">Subject</span>
                  <input
                    #subjectInput
                    class="ar-field__input"
                    maxlength="512"
                    [readOnly]="!canEdit()"
                    [value]="subject()"
                    (input)="subject.set($any($event.target).value)"
                    (focus)="lastField.set('subject')"
                  />
                </label>
              }

              <label class="fld">
                <span class="fld__k">{{
                  t.key === 'Layout' ? 'Layout (HTML)' : 'Body (HTML)'
                }}</span>
                <textarea
                  #bodyInput
                  class="ar-field__input et__code"
                  rows="16"
                  spellcheck="false"
                  [readOnly]="!canEdit()"
                  [value]="body()"
                  (input)="body.set($any($event.target).value)"
                  (focus)="lastField.set('body')"
                ></textarea>
              </label>

              <div class="et__vars">
                <span class="fld__k">Variables {{ canEdit() ? '— click to insert' : '' }}</span>
                <div class="et__var-list">
                  @for (v of t.variables; track v.name) {
                    <button
                      type="button"
                      class="et__var"
                      [disabled]="!canEdit()"
                      [title]="v.description + ' — e.g. ' + v.sample"
                      (click)="insert(v)"
                    >
                      {{ v.name }}
                    </button>
                  }
                </div>
              </div>

              <div class="et__actions">
                @if (canEdit()) {
                  <button
                    ar-button
                    type="button"
                    variant="primary"
                    [disabled]="busy() || !dirty()"
                    (click)="save()"
                  >
                    {{ busy() ? 'Saving…' : 'Save' }}
                  </button>
                  <button
                    ar-button
                    type="button"
                    variant="ghost"
                    [disabled]="busy() || !dirty()"
                    (click)="discard()"
                  >
                    Discard changes
                  </button>
                  @if (isCustom(t.key)) {
                    <button
                      ar-button
                      type="button"
                      variant="ghost"
                      [disabled]="busy()"
                      (click)="deleteCustom()"
                    >
                      Delete template
                    </button>
                  } @else if (t.isCustomized) {
                    <button
                      ar-button
                      type="button"
                      variant="ghost"
                      [disabled]="busy()"
                      (click)="restore()"
                    >
                      Restore default
                    </button>
                  }
                } @else {
                  <span class="et__muted">You can read these templates but not change them.</span>
                }
              </div>
            </ar-card>

            <ar-card heading="Preview">
              @if (previewError(); as e) {
                <ar-banner tone="warn">{{ e }}</ar-banner>
              }
              @if (previewSubject(); as s) {
                <p class="et__subject"><span>Subject</span> {{ s }}</p>
              }
              <iframe
                class="et__frame"
                title="Email preview"
                sandbox=""
                referrerpolicy="no-referrer"
                [srcdoc]="previewHtml()"
              ></iframe>
              <p class="et__muted">
                Sample values are filled in. Links in the preview do not open.
              </p>
            </ar-card>
          } @else if (!error()) {
            <ar-state [loading]="true" />
          }
        </div>
      </div>
    }

    <ng-template #formsTpl>
      @if (createDialog()) {
        <ar-dialog title="New email template" (dismiss)="close()">
          @if (createError(); as e) {
            <ar-banner tone="bad">{{ e }}</ar-banner>
          }
          <label class="fld">
            <span class="fld__k">Template Key (unique identifier)</span>
            <input
              required
              class="ar-field__input"
              maxlength="128"
              placeholder="e.g. OrderConfirmation"
              [value]="newKey()"
              (input)="newKey.set($any($event.target).value)"
            />
          </label>
          <label class="fld">
            <span class="fld__k">Display Name</span>
            <input
              required
              class="ar-field__input"
              maxlength="256"
              placeholder="e.g. Order confirmation"
              [value]="newDisplayName()"
              (input)="newDisplayName.set($any($event.target).value)"
            />
          </label>
          <label class="fld">
            <span class="fld__k">Description</span>
            <input
              class="ar-field__input"
              maxlength="1024"
              placeholder="e.g. Sent when a customer places an order"
              [value]="newDesc()"
              (input)="newDesc.set($any($event.target).value)"
            />
          </label>
          <label class="fld">
            <span class="fld__k">Subject</span>
            <input
              class="ar-field__input"
              maxlength="512"
              [placeholder]="'e.g. Order confirmed · {{ model.workspace_name }}'"
              [value]="newSubject()"
              (input)="newSubject.set($any($event.target).value)"
            />
          </label>
          <label class="fld">
            <span class="fld__k">Body (HTML)</span>
            <textarea
              class="ar-field__input et__code"
              rows="8"
              spellcheck="false"
              [value]="newBody()"
              (input)="newBody.set($any($event.target).value)"
            ></textarea>
          </label>
          <div dialogActions>
            <button ar-button type="button" variant="ghost" (click)="close()">Cancel</button>
            <button
              ar-button
              type="button"
              variant="primary"
              [disabled]="creating()"
              (click)="submitCreate()"
            >
              {{ creating() ? 'Creating…' : 'Create template' }}
            </button>
          </div>
        </ar-dialog>
      }
    </ng-template>
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 0;
      min-width: 0;
    }
    .et {
      flex: 1;
      min-height: 0;
      min-width: 0;
      padding: var(--ar-space-5);
      display: grid;
      grid-template-columns: minmax(220px, 280px) minmax(0, 1fr);
      gap: var(--ar-space-4);
      align-items: start;
      overflow-x: auto;
    }
    @include bp.tablet {
      .et {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .et__list {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1h);
    }
    .et__item {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--ar-space-1);
      padding: var(--ar-space-2h) var(--ar-space-3);
      text-align: left;
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-inset);
      background: var(--ar-white);
      cursor: pointer;
    }
    .et__item--on {
      border-color: var(--ar-blue-600);
      box-shadow: inset 3px 0 0 var(--ar-blue-600);
    }
    .et__item-name {
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .et__item-desc {
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .et__main {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-4);
      min-width: 0;
      overflow-x: auto;
    }
    .et__muted {
      margin: 0 0 var(--ar-space-3);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .fld {
      display: block;
      margin-bottom: var(--ar-space-3);
    }
    .fld__k {
      display: block;
      margin-bottom: var(--ar-space-1);
      font: 500 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .et__code {
      font: 400 var(--ar-fs-sm)/1.5 var(--ar-font-mono);
      white-space: pre;
      resize: vertical;
      width: 100%;
    }
    .et__var-list {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-1h);
    }
    .et__var {
      padding: var(--ar-space-1) var(--ar-space-2);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-pill);
      background: var(--ar-bg-100);
      font: 400 var(--ar-fs-xs) var(--ar-font-mono);
      color: var(--ar-ink-700);
      cursor: pointer;
    }
    .et__var:disabled {
      cursor: default;
    }
    .et__actions {
      display: flex;
      gap: var(--ar-space-2);
      margin-top: var(--ar-space-4);
    }
    .et__subject {
      margin: 0 0 var(--ar-space-2h);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .et__subject span {
      color: var(--ar-ink-500);
      font-weight: 400;
      margin-right: var(--ar-space-1h);
    }
    .et__frame {
      width: 100%;
      height: 360px;
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-chip);
      background: var(--ar-white);
    }
  `,
})
export class ArEmailTemplates {
  private static readonly BUILT_IN_KEYS = new Set([
    'Layout',
    'Invitation',
    'PasswordReset',
    'PasswordChanged',
    'ForgotWorkspace',
    'SigningLink',
    'SigningCode',
    'EmailConfirmation',
  ]);

  private readonly api = inject(TextTemplateService);
  private readonly permissions = inject(PermissionService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly dialogs = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly router = inject(Router, { optional: true });

  protected readonly mode = (this.route?.snapshot?.data?.['mode'] as string | undefined) ?? 'list';
  protected readonly isPage = this.mode !== 'list';

  protected readonly pageTitle = computed(() =>
    this.mode === 'new' ? 'New email template' : 'Email templates',
  );

  private readonly subjectInput = viewChild<ElementRef<HTMLInputElement>>('subjectInput');
  private readonly bodyInput = viewChild<ElementRef<HTMLTextAreaElement>>('bodyInput');

  protected readonly canEdit = grantedPolicy('AutoReach.TextTemplates.Edit', this.permissions);

  private readonly listTick = signal(0);
  private readonly listResource = rxResource({
    params: () => ({ t: this.listTick() }),
    stream: () => this.api.getList(),
    defaultValue: { items: [] as EmailTemplateSummaryDto[] },
  });
  protected readonly templates = computed<EmailTemplateSummaryDto[]>(
    () => settled(this.listResource, { items: [] }).items ?? [],
  );

  protected readonly selectedKey = signal<string | null>(null);
  protected readonly template = signal<EmailTemplateDto | null>(null);
  protected readonly subject = signal('');
  protected readonly body = signal('');
  protected readonly lastField = signal<'subject' | 'body'>('body');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly createDialog = signal(false);
  protected readonly newKey = signal('');
  protected readonly newDisplayName = signal('');
  protected readonly newDesc = signal('');
  protected readonly newSubject = signal('');
  protected readonly newBody = signal('');
  protected readonly creating = signal(false);
  protected readonly createError = signal<string | null>(null);

  protected readonly dirty = computed(() => {
    const t = this.template();
    if (!t) return false;
    return this.body() !== t.body || (t.hasSubject && this.subject() !== (t.subject ?? ''));
  });

  protected readonly previewHtml = signal<SafeHtml>('');
  protected readonly previewSubject = signal<string | null>(null);
  protected readonly previewError = signal<string | null>(null);
  private previewTimer: ReturnType<typeof setTimeout> | undefined;
  private previewSeq = 0;

  constructor() {
    if (this.mode === 'new') {
      this.openCreate();
    }

    // Open the first template once the list arrives.
    effect(() => {
      const first = this.templates()[0];
      if (first && this.selectedKey() === null) void this.load(first.key);
    });

    // Re-render the preview a moment after the wording stops changing.
    effect(() => {
      const key = this.selectedKey();
      const body = this.body();
      const subject = this.subject();
      if (!key || !this.template()) return;
      clearTimeout(this.previewTimer);
      this.previewTimer = setTimeout(() => void this.preview(key, subject, body), PREVIEW_DELAY_MS);
    });
  }

  protected goCreate(): void {
    if (this.router) void this.router.navigate(['/templates/email/new']);
    else this.openCreate();
  }

  protected close(): void {
    this.createDialog.set(false);
    if (this.isPage && this.router) {
      void this.router.navigate(['/templates/email']);
    }
  }

  protected isCustom(key: string): boolean {
    return !ArEmailTemplates.BUILT_IN_KEYS.has(key);
  }

  protected openCreate(): void {
    this.newKey.set('');
    this.newDisplayName.set('');
    this.newDesc.set('');
    this.newSubject.set('{{ model.workspace_name }} — Notification');
    this.newBody.set(
      `<h2 style="margin:0 0 10px;font-size:var(--ar-fs-xl)">Hello {{ model.recipient_name | html.escape }},</h2>\n<p style="margin:0 0 14px">This is a notification from {{ model.workspace_name | html.escape }}.</p>\n<p style="margin:0 0 14px"><a href="{{ model.action_url | html.escape }}">View details</a></p>`,
    );
    this.createError.set(null);
    this.createDialog.set(true);
  }

  protected async submitCreate(): Promise<void> {
    const key = this.newKey().trim();
    const displayName = this.newDisplayName().trim();
    if (!key || !displayName) {
      this.createError.set('Please provide a key and display name.');
      return;
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(key)) {
      this.createError.set('Key can only contain letters, numbers, underscores and hyphens.');
      return;
    }
    this.creating.set(true);
    this.createError.set(null);
    try {
      const created = await firstValueFrom(
        this.api.create({
          key,
          displayName,
          description: this.newDesc().trim() || null,
          subject: this.newSubject().trim() || null,
          body: this.newBody(),
        }),
      );
      this.createDialog.set(false);
      this.listTick.update((n) => n + 1);
      this.show(created);
      this.selectedKey.set(created.key);
      this.toast.success(`Template "${displayName}" created.`);
      if (this.isPage && this.router) {
        void this.router.navigate(['/templates/email']);
      }
    } catch (e) {
      this.createError.set(readApiError(e));
    } finally {
      this.creating.set(false);
    }
  }

  protected async deleteCustom(): Promise<void> {
    const t = this.template();
    if (!t || this.busy()) return;
    if (
      !(await this.dialogs.confirm({
        title: `Delete "${t.displayName}"?`,
        message: 'This email template will be permanently removed.',
        confirmText: 'Delete',
      }))
    ) {
      return;
    }
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.delete(t.key));
      this.toast.success('Template deleted.');
      this.template.set(null);
      this.selectedKey.set(null);
      this.listTick.update((n) => n + 1);
    } catch (e) {
      this.error.set(readApiError(e));
    } finally {
      this.busy.set(false);
    }
  }

  protected async select(key: string): Promise<void> {
    if (key === this.selectedKey()) return;
    if (
      this.dirty() &&
      !(await this.dialogs.confirm({
        title: 'Discard your changes?',
        message: 'The changes to this template have not been saved.',
        confirmText: 'Discard',
      }))
    ) {
      return;
    }
    await this.load(key);
  }

  private async load(key: string): Promise<void> {
    this.selectedKey.set(key);
    this.error.set(null);
    try {
      this.show(await firstValueFrom(this.api.get(key)));
    } catch (e) {
      this.template.set(null);
      this.error.set(readApiError(e));
    }
  }

  private show(t: EmailTemplateDto): void {
    this.template.set(t);
    this.subject.set(t.subject ?? '');
    this.body.set(t.body);
  }

  protected insert(v: EmailTemplateVariableDto): void {
    const t = this.template();
    const toSubject = this.lastField() === 'subject' && !!t?.hasSubject && v.name !== 'content';
    const field = toSubject ? this.subjectInput()?.nativeElement : this.bodyInput()?.nativeElement;
    const target = toSubject ? this.subject : this.body;
    const value = target();
    const start = field?.selectionStart ?? value.length;
    const end = field?.selectionEnd ?? value.length;
    const next = insertAt(value, start, end, variableSnippet(v, toSubject));
    target.set(next.value);
    // Put the caret after what was inserted, once Angular has written the new value.
    queueMicrotask(() => {
      field?.focus();
      field?.setSelectionRange(next.caret, next.caret);
    });
  }

  protected async save(): Promise<void> {
    const t = this.template();
    if (!t || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      this.show(
        await firstValueFrom(
          this.api.update(t.key, {
            subject: t.hasSubject ? this.subject() : null,
            body: this.body(),
          }),
        ),
      );
      this.listTick.update((n) => n + 1);
    } catch (e) {
      this.error.set(readApiError(e));
    } finally {
      this.busy.set(false);
    }
  }

  protected discard(): void {
    const t = this.template();
    if (t) this.show(t);
  }

  protected async restore(): Promise<void> {
    const t = this.template();
    if (!t || this.busy()) return;
    if (
      !(await this.dialogs.confirm({
        title: 'Restore the default wording?',
        message: 'Your changes to this email are removed. It goes back to the platform wording.',
        confirmText: 'Restore',
      }))
    ) {
      return;
    }
    this.busy.set(true);
    try {
      this.show(await firstValueFrom(this.api.restoreDefault(t.key)));
      this.listTick.update((n) => n + 1);
      this.toast.success('Default wording restored.');
    } catch (e) {
      this.error.set(readApiError(e));
    } finally {
      this.busy.set(false);
    }
  }

  private async preview(key: string, subject: string, body: string): Promise<void> {
    const seq = ++this.previewSeq;
    const t = this.template();
    try {
      const r = await firstValueFrom(
        this.api.preview(key, { subject: t?.hasSubject ? subject : null, body }),
      );
      if (seq !== this.previewSeq) return;
      // Safe to trust: it is shown only in a frame with an empty sandbox — no scripts, no
      // same-origin access — and Angular's sanitiser would otherwise strip the inline styles
      // every email relies on.
      this.previewHtml.set(this.sanitizer.bypassSecurityTrustHtml(r.html));
      this.previewSubject.set(t?.hasSubject ? r.subject : null);
      this.previewError.set(null);
    } catch (e) {
      if (seq !== this.previewSeq) return;
      this.previewError.set(readApiError(e));
    }
  }
}
