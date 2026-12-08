import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { firstValueFrom } from 'rxjs';

import {
  NumberMigrationDto,
  NumberMigrationService,
  NumberMigrationSource,
  NumberMigrationStatus,
  VerificationCodeMethod,
} from '@autoreach/api/channels';
import {
  TemplateService,
  TemplateSyncOutcome,
  type SubmitDraftsResultDto,
  type TemplateSyncItemDto,
  type TemplateSyncReportDto,
} from '@autoreach/api/messaging';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArButton, ArChip, ArPasswordField } from '@autoreach/ui';
import { ArSelect } from '@autoreach/ui/select';

/**
 * Guided migration of a number onto the Cloud API (M02-8), from the WhatsApp Business app
 * or from another provider (BSP). The first step is an explicit, recorded acknowledgement —
 * chat-history loss for the app, or the cutover for another provider — and the API refuses
 * to start without it.
 */
@Component({
  selector: 'ar-migrate-number',
  imports: [ArTopbar, ArButton, ArChip, ArSelect, ArPasswordField, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './migrate-number.html',
  styleUrl: './migrate-number.scss',
})
export class ArMigrateNumber {
  private readonly api = inject(NumberMigrationService);
  private readonly templatesApi = inject(TemplateService);

  protected readonly S = NumberMigrationStatus;
  protected readonly Src = NumberMigrationSource;
  protected readonly Outcome = TemplateSyncOutcome;
  private readonly tick = signal(0);

  private readonly resource = rxResource({
    params: () => ({ tick: this.tick() }),
    stream: () => this.api.getList(),
    defaultValue: { items: [] as NumberMigrationDto[] },
  });
  protected readonly migrations = computed(() => this.resource.value().items ?? []);

  protected readonly cc = signal('91');
  protected readonly phone = signal('');
  protected readonly waba = signal('');
  protected readonly token = signal('');
  protected readonly source = signal(NumberMigrationSource.WhatsAppBusinessApp);
  protected readonly provider = signal('');
  protected readonly acknowledged = signal(false);
  protected readonly fromProvider = computed(
    () => this.source() === NumberMigrationSource.OtherProvider,
  );
  protected readonly method = signal(VerificationCodeMethod.Sms);
  protected readonly code = signal('');
  protected readonly pin = signal('');
  protected readonly busy = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  // The Templates panel: what the customer's templates did when pulled in from their WhatsApp account.
  protected readonly reportFor = signal<NumberMigrationDto | null>(null);
  protected readonly report = signal<TemplateSyncReportDto | null>(null);
  protected readonly reportError = signal<string | null>(null);
  protected readonly checking = signal(false);

  // Templates that were with the old provider: imported from the file they export, as drafts.
  protected readonly importReport = signal<TemplateSyncReportDto | null>(null);
  protected readonly importing = signal(false);
  protected readonly importError = signal<string | null>(null);
  protected readonly submitResult = signal<SubmitDraftsResultDto | null>(null);
  protected readonly submitting = signal(false);

  protected readonly importSummary = computed(() => {
    const items = this.importReport()?.items ?? [];
    const count = (o: TemplateSyncOutcome) => items.filter((i) => i.outcome === o).length;
    return {
      drafted: count(TemplateSyncOutcome.Drafted),
      already: count(TemplateSyncOutcome.AlreadyPresent),
      skipped: count(TemplateSyncOutcome.Skipped),
    };
  });

  protected readonly reportSummary = computed(() => {
    const items = this.report()?.items ?? [];
    const skipped = items.filter((i) => this.isNotImported(i)).length;
    const usable = items.filter((i) => !this.isNotImported(i));
    return {
      total: items.length,
      ready: usable.filter((i) => i.status?.toUpperCase() === 'APPROVED').length,
      waiting: usable.filter(
        (i) =>
          !['APPROVED', 'REJECTED', 'DISABLED', 'PAUSED'].includes(i.status?.toUpperCase() ?? ''),
      ).length,
      blocked: usable.filter((i) =>
        ['REJECTED', 'DISABLED', 'PAUSED'].includes(i.status?.toUpperCase() ?? ''),
      ).length,
      skipped,
    };
  });

  protected readonly active = computed(() =>
    this.migrations().find(
      (m) =>
        m.status !== NumberMigrationStatus.Completed && m.status !== NumberMigrationStatus.Failed,
    ),
  );

  protected statusLabel(s?: NumberMigrationStatus): string {
    switch (s) {
      case NumberMigrationStatus.Started:
        return 'Started';
      case NumberMigrationStatus.WarningAcknowledged:
        return 'Ready for the code';
      case NumberMigrationStatus.CodeRequested:
        return 'Code sent';
      case NumberMigrationStatus.Completed:
        return 'Migrated';
      case NumberMigrationStatus.Failed:
        return 'Failed';
      default:
        return '';
    }
  }

  private isNotImported(i: TemplateSyncItemDto): boolean {
    return (
      i.outcome === TemplateSyncOutcome.Skipped || i.outcome === TemplateSyncOutcome.NotImported
    );
  }

  protected outcomeLabel(o: TemplateSyncOutcome): string {
    switch (o) {
      case TemplateSyncOutcome.Adopted:
        return 'Imported';
      case TemplateSyncOutcome.AlreadyPresent:
        return 'Already here';
      case TemplateSyncOutcome.Refreshed:
        return 'Updated';
      case TemplateSyncOutcome.Skipped:
        return 'Not imported';
      case TemplateSyncOutcome.NotImported:
        return 'Needs permission';
      case TemplateSyncOutcome.Drafted:
        return 'Draft created';
    }
  }

  protected statusTone(status?: string | null): 'good' | 'bad' | 'amber' | 'neutral' {
    switch (status?.toUpperCase()) {
      case 'APPROVED':
        return 'good';
      case 'REJECTED':
      case 'DISABLED':
      case 'PAUSED':
        return 'bad';
      case 'PENDING':
      case 'IN_APPEAL':
        return 'amber';
      default:
        return 'neutral';
    }
  }

  /**
   * Pulls the customer's templates in from their WhatsApp account and lists what happened to each, so
   * "are their approved templates available?" is answered from the screen. Safe to repeat.
   */
  protected async checkTemplates(m: NumberMigrationDto): Promise<void> {
    if (!m.channelId) return;
    this.reportFor.set(m);
    this.report.set(null);
    this.reportError.set(null);
    this.checking.set(true);
    try {
      this.report.set(await firstValueFrom(this.templatesApi.syncFromMetaWithReport(m.channelId)));
    } catch (e: unknown) {
      this.reportError.set(e instanceof Error ? e.message : 'The templates could not be checked.');
    } finally {
      this.checking.set(false);
    }
  }

  protected closeReport(): void {
    this.reportFor.set(null);
    this.report.set(null);
    this.reportError.set(null);
    this.importReport.set(null);
    this.importError.set(null);
    this.submitResult.set(null);
  }

  /** Reads the file the old provider exported and turns what it can into drafts on this number. */
  protected async importFile(event: Event, m: NumberMigrationDto): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !m.channelId) return;
    this.importing.set(true);
    this.importError.set(null);
    this.submitResult.set(null);
    try {
      const json = await file.text();
      this.importReport.set(
        await firstValueFrom(this.templatesApi.importFromFile({ channelId: m.channelId, json })),
      );
    } catch (e: unknown) {
      this.importReport.set(null);
      this.importError.set(e instanceof Error ? e.message : 'The file could not be imported.');
    } finally {
      this.importing.set(false);
    }
  }

  /** Sends the drafts on this number to Meta for review. Meta approves them on this account, or does not. */
  protected async submitDrafts(m: NumberMigrationDto): Promise<void> {
    if (!m.channelId) return;
    this.submitting.set(true);
    this.importError.set(null);
    try {
      this.submitResult.set(await firstValueFrom(this.templatesApi.submitDrafts(m.channelId)));
    } catch (e: unknown) {
      this.importError.set(e instanceof Error ? e.message : 'The drafts could not be submitted.');
    } finally {
      this.submitting.set(false);
    }
  }

  protected async start(): Promise<void> {
    if (!this.acknowledged()) {
      this.error.set(
        this.fromProvider()
          ? 'You must confirm the cutover to continue.'
          : 'You must acknowledge the chat-history warning to continue.',
      );
      return;
    }
    if (this.fromProvider() && !this.provider().trim()) {
      this.error.set('Enter the provider the number is moving from.');
      return;
    }
    if (!this.phone().trim() || !this.waba().trim()) {
      this.error.set('Enter the number and the WABA ID.');
      return;
    }
    this.busy.set('start');
    this.error.set(null);
    try {
      await firstValueFrom(
        this.api.start({
          countryCode: this.cc().trim(),
          phoneNumber: this.phone().trim(),
          wabaId: this.waba().trim(),
          acknowledgeChatHistoryLoss: !this.fromProvider(),
          source: this.source(),
          providerName: this.fromProvider() ? this.provider().trim() : undefined,
          acknowledgeProviderCutover: this.fromProvider(),
          accessToken: this.token().trim() || undefined,
        }),
      );
      this.acknowledged.set(false);
      this.token.set('');
      this.tick.update((n) => n + 1);
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Could not start the migration.');
    } finally {
      this.busy.set(null);
    }
  }

  protected async requestCode(m: NumberMigrationDto): Promise<void> {
    this.busy.set('code');
    this.error.set(null);
    try {
      await firstValueFrom(this.api.requestCode(m.id!, this.method()));
      this.tick.update((n) => n + 1);
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Could not request the code.');
    } finally {
      this.busy.set(null);
    }
  }

  protected async verify(m: NumberMigrationDto): Promise<void> {
    if (!this.code().trim() || this.pin().trim().length !== 6) {
      this.error.set('Enter the 6-digit code and a 6-digit two-step PIN.');
      return;
    }
    this.busy.set('verify');
    this.error.set(null);
    try {
      const done = await firstValueFrom(
        this.api.verify(m.id!, { code: this.code().trim(), twoStepPin: this.pin().trim() }),
      );
      this.code.set('');
      this.pin.set('');
      this.tick.update((n) => n + 1);
      if (done.status === NumberMigrationStatus.Completed && done.channelId) {
        // The number is moved, and the customer's approved templates come with the account only once
        // they are imported — do it now and show what happened rather than leaving it to be remembered.
        this.busy.set(null);
        if (done.templateReport || done.templateReportError) {
          // The migration already did it on the server; show that, don't ask Meta twice.
          this.reportFor.set(done);
          this.report.set(done.templateReport ?? null);
          this.reportError.set(done.templateReportError ?? null);
        } else {
          await this.checkTemplates(done);
        }
      }
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'The code could not be verified.');
    } finally {
      this.busy.set(null);
    }
  }
}
