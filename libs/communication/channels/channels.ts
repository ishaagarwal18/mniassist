import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LocalizationPipe, PermissionService } from '@abp/ng.core';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ArSlot } from '@autoreach/ui/slot';
import { COMMUNICATION_SLOT } from '../communication.slot';

import { ChannelService } from '@autoreach/core/services/channel.service';
import { PlanService } from '@autoreach/core/services/plan.service';
import { ChannelService as ChannelApi } from '@autoreach/api/channels';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { firstValueFrom } from 'rxjs';
import {
  Channel,
  CoexistenceSyncStatus,
  QualityRating,
  TIER_LABEL,
  TIER_LIMIT,
} from '@autoreach/core/models/channel.model';
import { count } from '@autoreach/core/util/format';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArButton, ArChip, ArMeter, ArState } from '@autoreach/ui';
import { ChipTone } from '@autoreach/ui/chip';
import { ArConnectNumberDialog } from './connect-number-dialog';
import { ArSmsInboundCard } from './sms-inbound-card';

const SYNC_TEXT: Record<CoexistenceSyncStatus, string> = {
  pending: 'Waiting to sync your contacts and chats from the WhatsApp Business app.',
  syncing: 'Syncing your contacts and chats. Keep the WhatsApp Business app open.',
  complete: 'Contacts and chats from the WhatsApp Business app are synced.',
  failed: 'The contact and chat sync did not finish.',
};

/**
 * Channels overview (M02). One card per connected number with its quality, tier and
 * rolling-24h consumption — the "channel health" surface the spec asks for. The
 * per-number PIN and display-name management is on /channels/numbers.
 */
@Component({
  selector: 'ar-channels',
  imports: [
    ArTopbar,
    ArButton,
    ArChip,
    ArMeter,
    RouterLink,
    ArConnectNumberDialog,
    ArSmsInboundCard,
    ArSlot,
    LocalizationPipe,
    NgTemplateOutlet,
    ArState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './channels.html',
  styleUrl: './channels.scss',
})
export class ArChannels {
  private readonly store = inject(ChannelService);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly router = inject(Router, { optional: true });
  private readonly api = inject(ChannelApi);
  private readonly toasts = inject(ToastService);
  private readonly plan = inject(PlanService);

  /** The host switched WhatsApp off for this workspace: numbers are kept, but nothing here can be used. */
  protected readonly whatsAppOff = computed(() => this.plan.isSwitchedOff('WhatsApp'));

  /** The number whose sync is being asked for again. */
  protected readonly retrying = signal<string | null>(null);

  protected syncText(sync: CoexistenceSyncStatus): string {
    return SYNC_TEXT[sync];
  }

  /** Asks Meta again for a WhatsApp Business app number's contacts and chats, while its 24-hour window is open. */
  protected async retrySync(channelId: string): Promise<void> {
    if (this.retrying()) return;
    this.retrying.set(channelId);
    try {
      await firstValueFrom(this.api.retryCoexistenceSync(channelId));
      this.store.reload();
      this.toasts.success(
        'Meta has been asked again to share your contacts and chats.',
        'Retry sync',
      );
    } catch (e) {
      const message = (e as { error?: { error?: { message?: string } } })?.error?.error?.message;
      this.toasts.warning(message ?? 'The sync could not be requested. Try again.', 'Retry sync');
    } finally {
      this.retrying.set(null);
    }
  }

  protected readonly mode = (this.route?.snapshot?.data?.['mode'] as string | undefined) ?? 'list';
  protected readonly isPage = this.mode !== 'list';

  protected readonly channels = this.store.channels;
  protected readonly loading = this.store.loading;
  protected readonly loadError = computed(() => !!this.store.error());
  protected reload(): void {
    this.store.reload();
  }
  protected readonly connectOpen = signal(false);
  protected readonly voiceAgentChannel = signal<string | null>(null);
  protected readonly slot = COMMUNICATION_SLOT;
  protected readonly voiceAgentOutputs = { close: () => this.close() };
  protected readonly canManageVoiceAgent = grantedPolicy(
    'AutoReach.Channels.Manage',
    inject(PermissionService),
  );

  protected readonly pageTitle = computed(() =>
    this.mode === 'connect' ? 'Connect a number' : 'Voice agent',
  );

  constructor() {
    if (this.mode === 'connect') {
      this.connectOpen.set(true);
    } else if (this.mode === 'voice-agent') {
      const id = this.route?.snapshot?.paramMap?.get('id');
      if (id) this.voiceAgentChannel.set(id);
    }
  }

  protected goConnect(): void {
    if (this.router) void this.router.navigate(['/channels/connect']);
    else this.connectOpen.set(true);
  }

  protected goVoiceAgent(channelId: string): void {
    if (this.router && channelId)
      void this.router.navigate(['/channels', channelId, 'voice-agent']);
    else this.voiceAgentChannel.set(channelId);
  }

  protected close(): void {
    this.connectOpen.set(false);
    this.voiceAgentChannel.set(null);
    if (this.isPage && this.router) {
      void this.router.navigate(['/channels']);
    }
  }

  protected readonly restrictedCount = computed(
    () => this.channels().filter((c) => c.restricted).length,
  );

  protected tierLabel(c: Channel): string {
    return TIER_LABEL[c.tier];
  }
  protected limit(c: Channel): number | null {
    return TIER_LIMIT[c.tier];
  }
  protected utilisation(c: Channel): number {
    const l = TIER_LIMIT[c.tier];
    return l == null ? 0 : Math.min(100, Math.round((c.used24h / l) * 100));
  }
  protected qualityTone(q: QualityRating): ChipTone {
    return q === 'green' ? 'good' : q === 'yellow' ? 'amber' : q === 'red' ? 'bad' : 'neutral';
  }
  protected count(n: number): string {
    return count(n);
  }
}
