import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { PermissionService } from '@abp/ng.core';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import {
  IpAllowListDto,
  SecurityPolicyService,
} from '@autoreach/api/identity/security-policy.service';
import type { SecurityPolicyDto, UpdateSecurityPolicyDto } from '@autoreach/api/identity/models';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArBanner, ArButton, ArCard } from '@autoreach/ui';

const DEFAULTS: SecurityPolicyDto = {
  passwordRequiredLength: 6,
  passwordRequiredUniqueChars: 1,
  passwordRequireDigit: true,
  passwordRequireLowercase: true,
  passwordRequireUppercase: true,
  passwordRequireNonAlphanumeric: true,
  forcePeriodicPasswordChange: false,
  passwordChangePeriodDays: 90,
  lockoutAllowedForNewUsers: true,
  lockoutMaxFailedAttempts: 5,
  lockoutDurationMinutes: 5,
  requireConfirmedEmail: false,
  unconfirmedEmailUsers: 0,
};

type Flag = {
  [K in keyof UpdateSecurityPolicyDto]: UpdateSecurityPolicyDto[K] extends boolean ? K : never;
}[keyof UpdateSecurityPolicyDto];
type Num = {
  [K in keyof UpdateSecurityPolicyDto]: UpdateSecurityPolicyDto[K] extends number ? K : never;
}[keyof UpdateSecurityPolicyDto];

/**
 * The workspace's sign-in rules: password strength, lockout after wrong passwords,
 * periodic password change and email confirmation. On the host, the default for every
 * workspace that has not chosen its own. Applied at the next password set or sign-in.
 */
@Component({
  selector: 'ar-security-policy',
  imports: [ArTopbar, ArCard, ArButton, ArBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Sign-in and password rules"
      subtitle="How strong passwords must be, and what happens after wrong ones"
      help="These rules apply to everyone in the workspace: to every new or changed password, and to every sign-in. Existing passwords keep working until they are next changed."
    >
      @if (canManage()) {
        <button
          ar-button
          type="button"
          variant="primary"
          [disabled]="busy() || !dirty()"
          (click)="save()"
        >
          {{ busy() ? 'Saving…' : 'Save' }}
        </button>
      }
    </ar-topbar>

    <div class="sp ar-scroll">
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      @if (!canManage()) {
        <ar-banner tone="teal">You can see these rules but not change them.</ar-banner>
      }

      <ar-card heading="Passwords">
        <div class="sp__grid">
          <label class="fld">
            <span class="fld__k">Minimum length</span>
            <input
              class="ar-field__input"
              type="number"
              min="6"
              max="128"
              [disabled]="!canManage()"
              [value]="form().passwordRequiredLength"
              (input)="num('passwordRequiredLength', $any($event.target).value)"
            />
          </label>
          <label class="fld">
            <span class="fld__k">Different characters, at least</span>
            <input
              class="ar-field__input"
              type="number"
              min="1"
              max="32"
              [disabled]="!canManage()"
              [value]="form().passwordRequiredUniqueChars"
              (input)="num('passwordRequiredUniqueChars', $any($event.target).value)"
            />
          </label>
        </div>
        <div class="sp__checks">
          @for (c of passwordChecks; track c.key) {
            <label class="chk">
              <input
                type="checkbox"
                [disabled]="!canManage()"
                [checked]="form()[c.key]"
                (change)="flag(c.key, $any($event.target).checked)"
              />
              {{ c.label }}
            </label>
          }
        </div>
        <label class="chk sp__gap">
          <input
            type="checkbox"
            [disabled]="!canManage()"
            [checked]="form().forcePeriodicPasswordChange"
            (change)="flag('forcePeriodicPasswordChange', $any($event.target).checked)"
          />
          Ask for a new password every
          <input
            class="ar-field__input sp__inline"
            type="number"
            min="7"
            max="730"
            [disabled]="!canManage() || !form().forcePeriodicPasswordChange"
            [value]="form().passwordChangePeriodDays"
            (input)="num('passwordChangePeriodDays', $any($event.target).value)"
          />
          days
        </label>
        <p class="sp__muted">Example of a password that passes: {{ example() }}</p>
      </ar-card>

      <ar-card heading="Wrong passwords">
        <label class="chk">
          <input
            type="checkbox"
            [disabled]="!canManage()"
            [checked]="form().lockoutAllowedForNewUsers"
            (change)="flag('lockoutAllowedForNewUsers', $any($event.target).checked)"
          />
          Lock an account after too many wrong passwords
        </label>
        <div class="sp__grid sp__gap">
          <label class="fld">
            <span class="fld__k">Wrong attempts before locking</span>
            <input
              class="ar-field__input"
              type="number"
              min="3"
              max="50"
              [disabled]="!canManage() || !form().lockoutAllowedForNewUsers"
              [value]="form().lockoutMaxFailedAttempts"
              (input)="num('lockoutMaxFailedAttempts', $any($event.target).value)"
            />
          </label>
          <label class="fld">
            <span class="fld__k">Locked for (minutes)</span>
            <input
              class="ar-field__input"
              type="number"
              min="1"
              max="1440"
              [disabled]="!canManage() || !form().lockoutAllowedForNewUsers"
              [value]="form().lockoutDurationMinutes"
              (input)="num('lockoutDurationMinutes', $any($event.target).value)"
            />
          </label>
        </div>
        <p class="sp__muted">Wrong two-step codes count too.</p>
      </ar-card>

      <ar-card heading="Email confirmation">
        <label class="chk">
          <input
            type="checkbox"
            [disabled]="!canManage()"
            [checked]="form().requireConfirmedEmail"
            (change)="flag('requireConfirmedEmail', $any($event.target).checked)"
          />
          Only let people sign in once their email address is confirmed
        </label>
        @if (policy().unconfirmedEmailUsers > 0) {
          <ar-banner tone="warn">
            {{ policy().unconfirmedEmailUsers }}
            {{ policy().unconfirmedEmailUsers === 1 ? 'person has' : 'people have' }} not confirmed
            their email yet. With this on, they cannot sign in until they do — the sign-in screen
            offers them a confirmation link.
          </ar-banner>
        }
      </ar-card>

      @if (ipList()?.available) {
        <ar-card heading="Allowed network addresses">
          <p class="sp__muted sp__first">
            Only let people use this workspace from these addresses, such as your office or VPN. One
            per line: a single address (203.0.113.7) or a range (203.0.113.0/24). Leave it empty to
            allow anywhere.
          </p>
          <label class="fld sp__gap" for="sp-ips">
            <span class="fld__k">Addresses and ranges</span>
            <textarea
              id="sp-ips"
              class="ar-field__input ar-mono"
              rows="5"
              translate="no"
              placeholder="203.0.113.0/24"
              [disabled]="!canManage()"
              [value]="ipText()"
              (input)="ipText.set($any($event.target).value)"
            ></textarea>
          </label>
          @if (ipList()?.yourAddress; as mine) {
            <p class="sp__muted">
              You are connected from <b class="ar-mono" translate="no">{{ mine }}</b
              >.
              @if (canManage()) {
                <button type="button" class="sp__link" (click)="addMine(mine)">Add it</button>
              }
            </p>
          }
          @if (ipError(); as e) {
            <ar-banner tone="bad">{{ e }}</ar-banner>
          }
          @if (canManage()) {
            <div class="sp__gap">
              <button
                ar-button
                type="button"
                variant="ghost"
                [disabled]="ipBusy() || ipText().trim() === (ipList()?.entries ?? '').trim()"
                (click)="saveIps()"
              >
                {{ ipBusy() ? 'Saving…' : 'Save addresses' }}
              </button>
            </div>
          }
          <p class="sp__muted">
            Applies to everyone signed in to this workspace, on every page. You cannot save a list
            that leaves out your own address. If people are locked out, the platform team can turn
            it off.
          </p>
        </ar-card>
      }
    </div>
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
    .sp {
      flex: 1;
      min-height: 0;
      min-width: 0;
      padding: var(--ar-space-5);
      max-width: 760px;
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-4);
    }
    /* Fields and checkboxes share the same two columns, so their edges line up (they used different
       auto-fill minimums and landed on different column edges). */
    .sp__grid,
    .sp__checks {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--ar-space-3) var(--ar-space-4);
    }
    .sp__checks {
      row-gap: var(--ar-space-2);
      margin-top: var(--ar-space-3);
    }
    @include bp.phone {
      .sp__grid,
      .sp__checks {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .sp__gap {
      margin-top: var(--ar-space-3);
    }
    .sp__inline {
      width: 80px;
      display: inline-block;
      margin: 0 var(--ar-space-1h);
    }
    .sp__muted {
      margin: var(--ar-space-2h) 0 0;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .fld {
      display: block;
    }
    .fld__k {
      display: block;
      margin-bottom: var(--ar-space-1);
      font: 500 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .sp__first {
      margin-top: 0;
    }
    .sp__link {
      border: 0;
      background: none;
      padding: 0;
      font: 500 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-blue-600);
      cursor: pointer;
      text-decoration: underline;
    }
    .chk {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
  `,
})
export class ArSecurityPolicy {
  private readonly api = inject(SecurityPolicyService);
  private readonly permissions = inject(PermissionService);
  private readonly dialogs = inject(ConfirmService);

  protected readonly passwordChecks: readonly { key: Flag; label: string }[] = [
    { key: 'passwordRequireDigit', label: 'A digit (0–9)' },
    { key: 'passwordRequireLowercase', label: 'A lowercase letter' },
    { key: 'passwordRequireUppercase', label: 'An uppercase letter' },
    { key: 'passwordRequireNonAlphanumeric', label: 'A symbol (! @ # …)' },
  ];

  protected readonly canManage = grantedPolicy('AutoReach.SecurityPolicy.Manage', this.permissions);

  protected readonly policy = signal<SecurityPolicyDto>(DEFAULTS);
  protected readonly form = signal<UpdateSecurityPolicyDto>(DEFAULTS);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly dirty = computed(() => {
    const p = this.policy();
    const f = this.form();
    return (Object.keys(f) as (keyof UpdateSecurityPolicyDto)[]).some((k) => f[k] !== p[k]);
  });

  /** A password that would pass, so the rules read as an example rather than a list. */
  protected readonly example = computed(() => examplePassword(this.form()));

  protected readonly ipList = signal<IpAllowListDto | null>(null);
  protected readonly ipText = signal('');
  protected readonly ipBusy = signal(false);
  protected readonly ipError = signal<string | null>(null);

  constructor() {
    void this.load();
    void this.loadIps();
  }

  private async loadIps(): Promise<void> {
    try {
      const l = await firstValueFrom(this.api.getIpAllowList());
      this.ipList.set(l);
      this.ipText.set(l.entries);
    } catch {
      // An older API without the list: the card stays hidden.
    }
  }

  protected addMine(address: string): void {
    const lines = this.ipText()
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l);
    if (!lines.includes(address)) this.ipText.set([...lines, address].join('\n'));
  }

  protected async saveIps(): Promise<void> {
    if (this.ipBusy()) return;
    const turningOn = !this.ipList()?.count && this.ipText().trim().length > 0;
    if (
      turningOn &&
      !(await this.dialogs.confirm({
        title: 'Limit sign-in to these addresses?',
        message:
          'Everyone in this workspace will only be able to use it from these addresses, starting with their next action. People elsewhere will see a message asking them to connect from an allowed network.',
        confirmText: 'Limit sign-in',
      }))
    ) {
      return;
    }
    this.ipBusy.set(true);
    this.ipError.set(null);
    try {
      const l = await firstValueFrom(this.api.setIpAllowList({ entries: this.ipText() }));
      this.ipList.set(l);
      this.ipText.set(l.entries);
    } catch (e) {
      this.ipError.set(readApiError(e));
    } finally {
      this.ipBusy.set(false);
    }
  }

  private async load(): Promise<void> {
    try {
      const p = await firstValueFrom(this.api.get());
      this.policy.set(p);
      this.form.set({ ...p });
    } catch (e) {
      this.error.set(readApiError(e));
    }
  }

  protected flag(key: Flag, value: boolean): void {
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  protected num(key: Num, value: string): void {
    const n = Number(value);
    if (Number.isFinite(n)) this.form.update((f) => ({ ...f, [key]: Math.round(n) }));
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    const f = this.form();
    if (
      f.requireConfirmedEmail &&
      !this.policy().requireConfirmedEmail &&
      this.policy().unconfirmedEmailUsers > 0 &&
      !(await this.dialogs.confirm({
        title: 'Require confirmed email addresses?',
        message: `${this.policy().unconfirmedEmailUsers} people have not confirmed their email and will not be able to sign in until they do.`,
        confirmText: 'Require it',
      }))
    ) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      const p = await firstValueFrom(this.api.update(f));
      this.policy.set(p);
      this.form.set({ ...p });
    } catch (e) {
      this.error.set(readApiError(e));
    } finally {
      this.busy.set(false);
    }
  }
}

/** The shortest password that meets these rules, built from readable parts. */
export function examplePassword(p: UpdateSecurityPolicyDto): string {
  let s = 'harbour';
  if (p.passwordRequireUppercase) s = 'H' + s.slice(1);
  if (p.passwordRequireDigit) s += '42';
  if (p.passwordRequireNonAlphanumeric) s += '!';
  const filler = 'tide';
  while (s.length < p.passwordRequiredLength) s += filler;
  return s;
}
