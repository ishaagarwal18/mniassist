import { errorMessage } from '@autoreach/core/util/error-message';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { firstValueFrom } from 'rxjs';

import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import type { ApiKeyDto } from '@autoreach/api/integrations/models';
import { IntegrationService } from '@autoreach/api/integrations/integration.service';
import { ArButton, ArChip, ArState, ArLoadFailed } from '@autoreach/ui';

/**
 * API keys for apps and customers to call the public API. A key's secret is shown once, when it is made;
 * after that only its prefix is listed. Revoking stops it at once.
 */
@Component({
  selector: 'ar-api-keys-card',
  imports: [ArLoadFailed, ArState, ArButton, ArChip, DatePipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../../ui/work-page.scss',
  styles: `
    :host {
      display: block;
      height: auto;
    }
  `,
  template: `
    <section class="wp__card">
      <h2 class="wp__title">API keys</h2>
      <p class="wp__muted">
        Create a separate key for each app or customer to track usage separately. Each key is shown
        once.
      </p>

      <div class="wp__row">
        <input
          class="ar-field__input wp__grow"
          placeholder="What the key is for, such as ERP sync"
          maxlength="128"
          [value]="name()"
          (input)="name.set($any($event.target).value)"
        />
        <button
          ar-button
          type="button"
          variant="primary"
          [disabled]="busy() !== null || !name().trim()"
          (click)="create()"
        >
          {{ busy() === 'create' ? 'Creating…' : 'Create key' }}
        </button>
      </div>

      @if (created(); as c) {
        <div class="wp__card u-mt-3" role="status">
          <p class="ar-label">New key for {{ c.name }} (shown once; copy it now)</p>
          <div class="wp__row">
            <code class="ar-mono wp__grow u-wrap-anywhere" translate="no">{{ c.secret }}</code>
            <button ar-button type="button" variant="ghost" (click)="copy(c.secret)">Copy</button>
            <button ar-button type="button" variant="ghost" (click)="created.set(null)">
              Done
            </button>
          </div>
        </div>
      }

      <ul class="wp__list u-mt-3">
        @if (loadError(); as e) {
          <ar-load-failed [message]="e" (retry)="load()" />
        }
        @for (k of keys(); track k.id) {
          <li class="wp__item">
            <span class="wp__grow">
              <span class="wp__name" translate="no">{{ k.name }}</span>
              <span class="wp__sub ar-mono" translate="no">{{ k.prefix }}…</span>
              <span class="wp__sub">
                Made {{ k.createdAtUtc | date: 'd MMM y' }} ·
                {{
                  k.lastUsedAtUtc
                    ? 'last used ' + (k.lastUsedAtUtc | date: 'd MMM y, HH:mm')
                    : 'never used'
                }}
              </span>
              <span class="wp__sub">
                This month: {{ k.currentMonthMessageCount ?? 0 }} metered messages · ₹{{
                  (k.currentMonthBilledInPaise ?? 0) / 100 | number: '1.2-2'
                }}
              </span>
            </span>
            @if (k.revokedAtUtc) {
              <ar-chip tone="neutral">Revoked {{ k.revokedAtUtc | date: 'd MMM y' }}</ar-chip>
            } @else {
              <ar-chip tone="good" [dot]="true">Active</ar-chip>
              <button
                ar-button
                type="button"
                variant="ghost"
                [disabled]="busy() !== null"
                (click)="revoke(k)"
              >
                {{ busy() === k.id ? 'Revoking…' : 'Revoke' }}
              </button>
            }
          </li>
        } @empty {
          <li class="wp__empty"><ar-state [empty]="true" emptyTitle="No API keys yet." /></li>
        }
      </ul>
    </section>
  `,
})
export class ArApiKeysCard implements OnInit {
  private readonly api = inject(IntegrationService);
  private readonly toasts = inject(ToastService);
  private readonly dialogs = inject(ConfirmService);

  protected readonly keys = signal<ApiKeyDto[]>([]);

  protected readonly loadError = signal<string | null>(null);
  protected readonly name = signal('');
  protected readonly busy = signal<string | null>(null);
  protected readonly created = signal<{ name: string; secret: string } | null>(null);

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected async load(): Promise<void> {
    this.loadError.set(null);
    try {
      this.keys.set(
        (await firstValueFrom(this.api.getApiKeys({ skipHandleError: true }))).items ?? [],
      );
    } catch (e: unknown) {
      this.keys.set([]);
      this.loadError.set(errorMessage(e, 'The API keys could not be loaded.'));
    }
  }

  protected async create(): Promise<void> {
    this.busy.set('create');
    try {
      const k = await firstValueFrom(
        this.api.createApiKey({ name: this.name().trim() }, { skipHandleError: true }),
      );
      this.created.set({ name: k.name ?? '', secret: k.secret ?? '' });
      this.name.set('');
      await this.load();
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, 'The key could not be created.'), 'API keys');
    } finally {
      this.busy.set(null);
    }
  }

  protected async revoke(k: ApiKeyDto): Promise<void> {
    const ok = await this.dialogs.confirm({
      title: `Revoke ${k.name}?`,
      message: 'Anything still using this key is refused from now on. This cannot be undone.',
      confirmText: 'Revoke key',
      tone: 'danger',
    });
    if (!ok) return;
    this.busy.set(k.id ?? null);
    try {
      await firstValueFrom(this.api.revokeApiKey(k.id!, { skipHandleError: true }));
      await this.load();
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, 'The key could not be revoked.'), 'API keys');
    } finally {
      this.busy.set(null);
    }
  }

  protected async copy(secret: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(secret);
      this.toasts.success('Key copied.', 'API keys');
    } catch {
      this.toasts.warning('Copy failed. Select the key and copy it by hand.', 'API keys');
    }
  }
}
