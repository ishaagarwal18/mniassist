import { FeatureFlagStore } from '@autoreach/core/services/feature-flag.store';
import { PermissionService } from '@abp/ng.core';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { CampaignStore } from '@autoreach/core/services/campaign.service';
import { ChannelService } from '@autoreach/core/services/channel.service';
import { PlanService } from '@autoreach/core/services/plan.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import type { TemplateDto } from '@autoreach/api/messaging/models';
import { TemplateStatus } from '@autoreach/api/messaging/template-status.enum';
import { withoutAuthentication } from '@autoreach/communication';
import { TemplateService as TemplateApi } from '@autoreach/api/messaging/template.service';
import { ArBanner } from '@autoreach/ui/banner';
import { ArButton } from '@autoreach/ui/button';
import { ArCard } from '@autoreach/ui/card';
import { ArChip } from '@autoreach/ui/chip';
import { ArIcon } from '@autoreach/ui/icon';
import { ChannelKind } from '@autoreach/api/channels/channel-kind.enum';
import { EmailChannelService } from '@autoreach/api/email/email-channel.service';
import {
  InstagramChannelDto,
  InstagramChannelService,
  SocialChannelState,
} from '@autoreach/api/social/social-channels.service';
import {
  SmsChannelService,
  SmsTemplateDto,
  SmsTemplateStatus,
} from '@autoreach/api/sms/sms-channel.service';
import {
  BLANK_CAMPAIGN_DRAFT,
  CAMPAIGN_KINDS,
  CampaignDraft,
  INSTAGRAM_MAX,
  campaignExtras,
  validateCampaignDraft,
} from './campaign-form.logic';

@Component({
  selector: 'ar-campaign-form',
  imports: [ArTopbar, ArButton, ArCard, ArBanner, ArIcon, ArChip, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './campaign-form.html',
  styleUrl: './campaign-form.scss',
})
export class ArCampaignForm implements OnInit {
  /** Marketing Lite sends only when the platform has the mm-lite flag on for this workspace. */
  private readonly flagStore = inject(FeatureFlagStore);
  protected readonly liteEnabled = () => this.flagStore.isOn('mm-lite');
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);
  private readonly toasts = inject(ToastService);
  private readonly store = inject(CampaignStore);
  private readonly channelService = inject(ChannelService);
  private readonly templateApi = inject(TemplateApi);
  private readonly emailApi = inject(EmailChannelService);
  private readonly smsApi = inject(SmsChannelService);
  private readonly instagramApi = inject(InstagramChannelService);

  protected readonly K = ChannelKind;
  private readonly plan = inject(PlanService);
  /** Only the channels the host has switched on for this workspace. */
  protected readonly kinds = CAMPAIGN_KINDS.filter((k) => this.plan.channelOn(k.value));
  protected readonly instagramMax = INSTAGRAM_MAX;
  protected readonly kind = computed(
    () => this.draft().kind ?? this.kinds[0]?.value ?? ChannelKind.WhatsApp,
  );

  /** The workspace's one email sender and one SMS sender; null until loaded or when not set up. */
  protected readonly emailSender = signal<{ id: string; label: string; ready: boolean } | null>(
    null,
  );
  protected readonly smsSender = signal<{ id: string; label: string } | null>(null);
  protected readonly smsTemplates = signal<SmsTemplateDto[]>([]);
  protected readonly instagramAccounts = signal<InstagramChannelDto[]>([]);
  protected readonly kindLoading = signal(false);

  protected readonly canCreate = grantedPolicy('AutoReach.Campaigns.Create', this.permissions);

  protected readonly channels = this.channelService.channels;
  protected readonly approvedTemplates = signal<TemplateDto[]>([]);
  protected readonly templatesLoading = signal(false);

  protected readonly draft = signal<CampaignDraft>({ ...BLANK_CAMPAIGN_DRAFT });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly selectedTemplate = computed<TemplateDto | undefined>(() =>
    this.approvedTemplates().find((t) => t.id === this.draft().templateId),
  );

  protected readonly selectedChannel = computed(() =>
    this.channels().find((c) => c.id === this.draft().channelId),
  );

  async ngOnInit(): Promise<void> {
    // WhatsApp switched off for this workspace: start on the first channel that is on.
    if (!this.plan.channelOn(ChannelKind.WhatsApp) && this.kinds.length > 0) {
      await this.chooseKind(this.kinds[0].value);
      return;
    }

    const list = this.channels();
    if (list.length > 0) {
      const firstId = list[0].id;
      this.draft.update((d) => ({ ...d, channelId: firstId }));
      await this.loadTemplates(firstId);
    }
  }

  /** Switches the channel kind and loads what that kind sends from. */
  protected async chooseKind(kind: ChannelKind): Promise<void> {
    this.draft.update((d) => ({ ...d, kind, channelId: '', templateId: '' }));
    this.error.set(null);
    this.approvedTemplates.set([]);
    if (kind === ChannelKind.WhatsApp) {
      const first = this.channels()[0]?.id ?? '';
      this.draft.update((d) => ({ ...d, channelId: first }));
      await this.loadTemplates(first);
      return;
    }
    this.kindLoading.set(true);
    try {
      if (kind === ChannelKind.Email) {
        const ch = await firstValueFrom(this.emailApi.getOrCreate({ skipHandleError: true }));
        this.emailSender.set({
          id: ch.id,
          label: `${ch.fromName} <${ch.fromAddress}>`,
          ready: ch.isSenderConfigured,
        });
        if (ch.isSenderConfigured) this.draft.update((d) => ({ ...d, channelId: ch.id }));
      } else if (kind === ChannelKind.Sms) {
        const [ch, templates] = await Promise.all([
          firstValueFrom(this.smsApi.getOrCreate({ skipHandleError: true })),
          firstValueFrom(this.smsApi.getTemplates({ skipHandleError: true })),
        ]);
        const approved = templates.filter((t) => t.status === SmsTemplateStatus.Approved);
        this.smsSender.set({ id: ch.id, label: ch.senderId });
        this.smsTemplates.set(approved);
        this.draft.update((d) => ({
          ...d,
          channelId: ch.senderId ? ch.id : '',
          templateId: approved[0]?.id ?? '',
        }));
      } else if (kind === ChannelKind.Instagram) {
        const r = await firstValueFrom(this.instagramApi.getList({ skipHandleError: true }));
        const active = (r.items ?? []).filter((a) => a.state === SocialChannelState.Active);
        this.instagramAccounts.set(active);
        this.draft.update((d) => ({ ...d, channelId: active[0]?.id ?? '' }));
      }
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'This channel could not be loaded.'));
    } finally {
      this.kindLoading.set(false);
    }
  }

  protected patchExtra(change: Partial<CampaignDraft>): void {
    this.draft.update((d) => ({ ...d, ...change }));
    this.error.set(null);
  }

  protected async chooseChannel(channelId: string): Promise<void> {
    this.draft.update((d) => ({ ...d, channelId, templateId: '' }));
    this.error.set(null);
    await this.loadTemplates(channelId);
  }

  protected patch(key: keyof CampaignDraft, value: string): void {
    this.draft.update((d) => ({ ...d, [key]: value }));
    this.error.set(null);
  }

  private async loadTemplates(channelId: string): Promise<void> {
    this.approvedTemplates.set([]);
    if (!channelId) return;

    this.templatesLoading.set(true);
    try {
      const page = await firstValueFrom(
        this.templateApi.getList({
          channelId,
          status: TemplateStatus.Approved,
          maxResultCount: 200,
          skipCount: 0,
        }),
      );

      if (channelId !== this.draft().channelId) return; // channel changed meanwhile

      const list = [...withoutAuthentication(page.items ?? [])].sort((a, b) =>
        (a.name ?? '').localeCompare(b.name ?? ''),
      );
      this.approvedTemplates.set(list);
      if (list.length > 0 && !this.draft().templateId) {
        this.draft.update((d) => ({ ...d, templateId: list[0]?.id ?? '' }));
      }
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The approved templates could not be loaded.'));
    } finally {
      this.templatesLoading.set(false);
    }
  }

  protected cancel(): void {
    void this.router.navigate(['/campaigns']);
  }

  protected async save(): Promise<void> {
    const currentDraft = this.draft();
    const hasTemplates =
      this.kind() === ChannelKind.Sms
        ? this.smsTemplates().length > 0
        : this.approvedTemplates().length > 0;
    const validationError = validateCampaignDraft(currentDraft, hasTemplates);

    if (validationError) {
      this.error.set(validationError);
      this.toasts.warning(validationError, 'Campaign');
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    try {
      const id = await this.store.create(
        currentDraft.name,
        currentDraft.channelId,
        currentDraft.templateId,
        campaignExtras(currentDraft),
      );
      this.toasts.success(`Campaign “${currentDraft.name.trim()}” created as draft.`);
      void this.router.navigate(['/campaigns'], { queryParams: { open: id } });
    } catch (e: unknown) {
      const msg = readApiError(e, 'The campaign could not be created.');
      this.error.set(msg);
      this.toasts.error(msg, 'Campaign');
    } finally {
      this.busy.set(false);
    }
  }
}
