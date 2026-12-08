import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ConfigStateService } from '@abp/ng.core';
import { firstValueFrom } from 'rxjs';

import { FeatureFlagService } from '@autoreach/api/platform/feature-flag.service';
import { registerFlagChecker } from '../auth/permission';
import { CurrentUserService } from './current-user.service';

/**
 * The platform's feature flags as they apply to this workspace (a per-workspace override wins over the global value).
 * Loaded once after sign-in and again on refresh(). A flag nobody has set reads as off.
 */
@Injectable({ providedIn: 'root' })
export class FeatureFlagStore {
  private readonly api = inject(FeatureFlagService);
  private readonly account = inject(CurrentUserService, { optional: true });
  private readonly flags = signal<ReadonlyMap<string, boolean>>(new Map());
  private loadedFor: string | null = null;
  private requestVersion = 0;

  /** True once the flags for the signed-in user have arrived. */
  readonly loaded = signal(false);
  readonly all = computed(() => this.flags());

  constructor() {
    registerFlagChecker((key) => this.isOn(key));
    const config = inject(ConfigStateService, { optional: true });
    config
      ?.getOne$('currentUser')
      .subscribe((user: { id?: string; isAuthenticated?: boolean } | undefined) => {
        const id = user?.isAuthenticated ? (user.id ?? 'user') : null;
        const key = id ? `${id}:${this.account?.tenantId() ?? ''}` : null;
        if (key && key !== this.loadedFor) {
          this.loadedFor = key;
          this.flags.set(new Map());
          this.loaded.set(false);
          void this.refresh(++this.requestVersion);
        } else if (!id) {
          this.loadedFor = null;
          this.requestVersion++;
          this.flags.set(new Map());
          this.loaded.set(false);
        }
      });
    effect(() => {
      const tenantId = this.account?.tenantId();
      const authenticated = this.account?.isAuthenticated();
      if (!authenticated || !this.account) return;
      const id = this.account.id() ?? 'user';
      const key = `${id}:${tenantId ?? ''}`;
      if (key === this.loadedFor) return;
      this.loadedFor = key;
      this.flags.set(new Map());
      this.loaded.set(false);
      void this.refresh(++this.requestVersion);
    });
  }

  isOn(key: string): boolean {
    return this.flags().get(key.toLowerCase()) === true;
  }

  async refresh(version = ++this.requestVersion): Promise<void> {
    try {
      const res = await firstValueFrom(this.api.getMyFlags({ skipHandleError: true }));
      if (version !== this.requestVersion || !this.account?.isAuthenticated()) return;
      this.flags.set(
        new Map(
          (res.items ?? []).filter((f) => f.key).map((f) => [f.key!.toLowerCase(), !!f.enabled]),
        ),
      );
    } catch {
      // Flags off is the safe default: a flagged screen stays hidden until the platform says otherwise.
    } finally {
      if (version === this.requestVersion) this.loaded.set(true);
    }
  }
}
