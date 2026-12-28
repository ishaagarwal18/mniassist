import { errorMessage } from '@autoreach/core/util/error-message';
import { ArPhoneField } from '@autoreach/ui/phone-field';
import { phoneProblem } from '@autoreach/core/util/phone-countries';
import { toInternationalDigits } from '@autoreach/core/util/phone-digits';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { PermissionService } from '@abp/ng.core';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  computed,
  untracked,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ConsentSource } from '@autoreach/api/contacts/consent-source.enum';
import { ContactPhoneNumberService } from '@autoreach/api/contacts/contact-phone-number.service';
import { ContactPhoneRole } from '@autoreach/api/contacts/contact-phone-role.enum';
import type { ContactPhoneNumberDto } from '@autoreach/api/contacts/models';
import { ArButton, ArChip, ArState, ArLoadFailed } from '@autoreach/ui';

import { numberState, ROLE_LABEL, ROLES, type NumberState } from './contact-phone-numbers.logic';

/**
 * A customer's extra phone numbers (accounts desk, owner…). A collection call goes to the customer's own number first and to these
 * only when that one is not answered; a number is called only once someone has recorded that it is registered with us for business
 * calls, and never after it has asked us to stop.
 */
@Component({
  selector: 'ar-contact-phone-numbers',
  imports: [ArLoadFailed, ArState, ArButton, ArChip, ArPhoneField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../../ui/work-page.scss',
  styles: `
    :host {
      display: block;
      height: auto;
    }
  `,
  template: `
    <section class="wp__card u-mt-3h">
      <h2 class="wp__title">Extra phone numbers</h2>
      <p class="wp__muted">
        Numbers to call when the customer's own number is not answered. A number is only ever called
        once it is registered with us for business calls and has not asked to stop.
      </p>

      <ul class="wp__list">
        @if (loadError(); as e) {
          <ar-load-failed [message]="e" (retry)="load(this.contactId())" />
        }
        @for (n of numbers(); track n.id; let first = $first) {
          <li class="wp__item">
            <span class="wp__grow">
              <span class="wp__name" translate="no">{{ n.number }}</span>
              <span class="wp__sub">
                {{ roleLabel(n.role) }}
                @if (n.label) {
                  · <span translate="no">{{ n.label }}</span>
                }
              </span>
            </span>
            <ar-chip [tone]="tone(n)" [dot]="true">{{ stateLabel(n) }}</ar-chip>
            @if (canUpdate()) {
              @if (!first) {
                <button
                  ar-button
                  type="button"
                  variant="quiet"
                  [disabled]="busy() !== null"
                  (click)="moveEarlier(n)"
                >
                  Earlier
                </button>
              }
              @if (state(n) === 'pending' && canManageConsent()) {
                <button
                  ar-button
                  type="button"
                  variant="ghost"
                  [disabled]="busy() !== null"
                  (click)="authorise(n)"
                >
                  Authorise
                </button>
              }
              @if (state(n) === 'optedOut' && canManageConsent()) {
                <button
                  ar-button
                  type="button"
                  variant="ghost"
                  [disabled]="busy() !== null"
                  (click)="putBack(n)"
                >
                  Put back
                </button>
              }
              @if (state(n) !== 'optedOut') {
                <button
                  ar-button
                  type="button"
                  variant="danger"
                  [disabled]="busy() !== null"
                  (click)="optOut(n)"
                >
                  Opt out
                </button>
              }
              <button
                ar-button
                type="button"
                variant="quiet"
                [disabled]="busy() !== null"
                (click)="remove(n)"
              >
                Remove
              </button>
            }
          </li>
        } @empty {
          <li class="wp__empty"><ar-state [empty]="true" emptyTitle="No extra numbers." /></li>
        }
      </ul>

      @if (canUpdate()) {
        <div class="wp__grid u-mt-3h">
          <div class="wp__field">
            <span>Phone number</span>
            <ar-phone-field format="plus" ariaLabel="Phone number" [(value)]="number" />
          </div>
          <label class="wp__field">
            <span>Whose number</span>
            <select
              class="ar-field__input"
              [value]="role()"
              (change)="role.set(+$any($event.target).value)"
            >
              @for (r of roles; track r) {
                <option [value]="r">{{ roleLabel(r) }}</option>
              }
            </select>
          </label>
          <label class="wp__field">
            <span>Name or desk (optional)</span>
            <input
              class="ar-field__input"
              maxlength="80"
              [value]="label()"
              (input)="label.set($any($event.target).value)"
            />
          </label>
          @if (canManageConsent()) {
            <label class="wp__field wp__field--wide">
              <span>
                <input
                  type="checkbox"
                  [checked]="authorised()"
                  (change)="authorised.set($any($event.target).checked)"
                />
                Registered with us for business calls
              </span>
            </label>
            @if (authorised()) {
              <label class="wp__field wp__field--wide">
                <span>How we know (for the record)</span>
                <input
                  class="ar-field__input"
                  maxlength="200"
                  [value]="note()"
                  (input)="note.set($any($event.target).value)"
                />
              </label>
            }
          }
        </div>
        <div class="wp__actions">
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="busy() !== null || !number().trim() || !!numberProblem()"
            (click)="add()"
          >
            {{ busy() === 'add' ? 'Adding…' : 'Add number' }}
          </button>
        </div>
      }
    </section>
  `,
})
export class ArContactPhoneNumbers {
  private readonly permissionGate = inject(PermissionService);
  protected readonly canUpdate = grantedPolicy('AutoReach.Contacts.Update', this.permissionGate);
  protected readonly canManageConsent = grantedPolicy(
    'AutoReach.Contacts.ManageConsent',
    this.permissionGate,
  );
  private readonly api = inject(ContactPhoneNumberService);
  private readonly toasts = inject(ToastService);
  private readonly dialogs = inject(ConfirmService);

  readonly contactId = input.required<string>();

  protected readonly roles = ROLES;
  protected readonly numbers = signal<ContactPhoneNumberDto[]>([]);
  protected readonly loadError = signal<string | null>(null);
  protected readonly number = signal('');
  /** What is wrong with the number for its country (its length), or null. */
  protected readonly numberProblem = computed(() =>
    phoneProblem(toInternationalDigits(this.number())),
  );
  protected readonly role = signal<ContactPhoneRole>(ContactPhoneRole.Accounts);
  protected readonly label = signal('');
  protected readonly authorised = signal(false);
  protected readonly note = signal('');
  protected readonly busy = signal<string | null>(null);

  constructor() {
    effect(() => {
      const id = this.contactId();
      untracked(() => void this.load(id));
    });
  }

  protected roleLabel(r: ContactPhoneRole | undefined): string {
    return r === undefined ? '' : (ROLE_LABEL[r] ?? 'Other');
  }

  protected state(n: ContactPhoneNumberDto): NumberState {
    return numberState(n);
  }

  protected tone(n: ContactPhoneNumberDto): 'good' | 'amber' | 'bad' {
    const s = numberState(n);
    return s === 'callable' ? 'good' : s === 'pending' ? 'amber' : 'bad';
  }

  protected stateLabel(n: ContactPhoneNumberDto): string {
    const s = numberState(n);
    return s === 'callable'
      ? 'Can be called'
      : s === 'pending'
        ? 'Not yet authorised'
        : 'Opted out';
  }

  protected async load(id: string): Promise<void> {
    this.loadError.set(null);
    try {
      const list = await firstValueFrom(this.api.getList(id, { skipHandleError: true }));
      this.numbers.set(list.items ?? []);
    } catch (e: unknown) {
      this.numbers.set([]);
      this.loadError.set(errorMessage(e, 'The phone numbers could not be loaded.'));
    }
  }

  protected async add(): Promise<void> {
    const problem = this.numberProblem();
    if (problem) {
      this.toasts.warning(problem, 'Phone numbers');
      return;
    }
    await this.run('add', async () => {
      await firstValueFrom(
        this.api.add(
          {
            contactId: this.contactId(),
            number: this.number().trim(),
            role: this.role(),
            label: this.label().trim() || null,
            authorisedForBusinessCalls: this.authorised(),
            source: ConsentSource.Manual,
            note: this.note().trim() || null,
          },
          { skipHandleError: true },
        ),
      );
      this.number.set('');
      this.label.set('');
      this.note.set('');
      this.authorised.set(false);
      this.toasts.success('Number added.', 'Phone numbers');
    });
  }

  protected async authorise(n: ContactPhoneNumberDto): Promise<void> {
    await this.run('authorise', async () => {
      await firstValueFrom(
        this.api.authorise(n.id!, { source: ConsentSource.Manual }, { skipHandleError: true }),
      );
      this.toasts.success('Number authorised.', 'Phone numbers');
    });
  }

  /** Putting a number back after it asked to stop overrides that request, so how the customer asked is written down. */
  protected async putBack(n: ContactPhoneNumberDto): Promise<void> {
    const v = await this.dialogs.prompt({
      title: 'Put this number back?',
      message: 'It asked us to stop. Only do this if the customer has asked for calls again.',
      confirmText: 'Put back',
      fields: [
        {
          key: 'note',
          label: 'How the customer asked to be called again',
          required: true,
          maxLength: 200,
        },
      ],
    });
    if (!v) return;
    await this.run('authorise', async () => {
      await firstValueFrom(
        this.api.authorise(
          n.id!,
          { source: ConsentSource.Manual, note: v['note'] },
          { skipHandleError: true },
        ),
      );
      this.toasts.success('Number put back.', 'Phone numbers');
    });
  }

  protected async optOut(n: ContactPhoneNumberDto): Promise<void> {
    const v = await this.dialogs.prompt({
      title: 'Stop calling this number?',
      message: 'It stays on file, marked, and is never called.',
      confirmText: 'Opt out',
      fields: [{ key: 'reason', label: 'What the customer said (optional)', maxLength: 200 }],
    });
    if (!v) return;
    await this.run('optOut', async () => {
      await firstValueFrom(
        this.api.optOut(n.id!, { reason: v['reason']?.trim() || null }, { skipHandleError: true }),
      );
      this.toasts.success('Number opted out.', 'Phone numbers');
    });
  }

  protected async remove(n: ContactPhoneNumberDto): Promise<void> {
    const ok = await this.dialogs.confirm({
      title: 'Remove this number?',
      message: 'It is taken off the customer.',
      confirmText: 'Remove',
      tone: 'danger',
    });
    if (!ok) return;
    await this.run('remove', async () => {
      await firstValueFrom(this.api.delete(n.id!, { skipHandleError: true }));
      this.toasts.success('Number removed.', 'Phone numbers');
    });
  }

  /** Swaps this number with the one before it, so it is tried earlier. */
  protected async moveEarlier(n: ContactPhoneNumberDto): Promise<void> {
    const list = this.numbers();
    const i = list.findIndex((x) => x.id === n.id);
    const before = list[i - 1];
    if (!before) return;
    await this.run('move', async () => {
      const a = before.priority ?? i;
      const b = n.priority ?? i + 1;
      // Equal priorities (numbers added without one) still swap: the earlier gets a lower one.
      const low = Math.min(a, b);
      const high = low === Math.max(a, b) ? low + 1 : Math.max(a, b);
      await firstValueFrom(
        this.api.update(
          n.id!,
          { role: n.role, label: n.label, priority: low },
          { skipHandleError: true },
        ),
      );
      await firstValueFrom(
        this.api.update(
          before.id!,
          { role: before.role, label: before.label, priority: high },
          { skipHandleError: true },
        ),
      );
    });
  }

  private async run(key: string, work: () => Promise<void>): Promise<void> {
    this.busy.set(key);
    try {
      await work();
      await this.load(this.contactId());
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, 'That did not save. Try again.'), 'Phone numbers');
    } finally {
      this.busy.set(null);
    }
  }
}
