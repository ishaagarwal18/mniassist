import { PermissionService } from '@abp/ng.core';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AssetEventKind } from '@autoreach/api/pipeline/asset-event-kind.enum';
import { AssetTwinService } from '@autoreach/api/pipeline/asset-twin.service';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArBanner, ArButton, ArChip, ArState } from '@autoreach/ui';
import {
  groupByDay,
  groupsWithEvents,
  inGroup,
  kindLabel,
  occurredAtFor,
  toTimelineEvent,
  TYPED_KINDS,
  type TimelineEvent,
  type TimelineGroup,
} from './machine-timeline.logic';

const PAGE = 50;

function todayInput(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * The machine's timeline: tickets, visits, part changes, AMC renewals and sticker scans written by the modules, plus the
 * changes a person logs from the field. Newest first, grouped by day.
 */
@Component({
  selector: 'ar-machine-timeline',
  imports: [ArButton, ArBanner, ArChip, ArState, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './machine-timeline.html',
  styleUrl: './machine-timeline.scss',
})
export class ArMachineTimeline {
  readonly assetId = input.required<string>();

  private readonly api = inject(AssetTwinService);
  private readonly toasts = inject(ToastService);
  private readonly permissions = inject(PermissionService);

  protected readonly canLog = grantedPolicy(
    'AutoReach.InstalledBase.Twin.LogChange',
    this.permissions,
  );

  protected readonly typedKinds = TYPED_KINDS;
  protected readonly kindLabel = kindLabel;
  protected readonly today = todayInput();

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly events = signal<TimelineEvent[]>([]);
  protected readonly total = signal(0);
  protected readonly group = signal<TimelineGroup>('all');
  protected readonly busy = signal(false);

  protected readonly formOpen = signal(false);
  protected readonly kind = signal<AssetEventKind>(AssetEventKind.Note);
  protected readonly summary = signal('');
  protected readonly date = signal('');

  protected readonly groups = computed(() => groupsWithEvents(this.events()));
  protected readonly days = computed(() =>
    groupByDay(this.events().filter((e) => inGroup(e, this.group()))),
  );
  protected readonly canLoadMore = computed(() => this.events().length < this.total());

  constructor() {
    effect(() => {
      this.assetId();
      void this.load(false);
    });
  }

  protected async load(more: boolean): Promise<void> {
    this.loading.set(!more);
    this.error.set(null);
    try {
      const page = await firstValueFrom(
        this.api.getTimeline({
          assetId: this.assetId(),
          skipCount: more ? this.events().length : 0,
          maxResultCount: PAGE,
        }),
      );
      const items = (page.items ?? []).map(toTimelineEvent);
      this.events.set(more ? [...this.events(), ...items] : items);
      this.total.set(page.totalCount ?? items.length);
    } catch (e) {
      this.error.set(readApiError(e, 'The timeline could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected openForm(): void {
    this.kind.set(AssetEventKind.Note);
    this.summary.set('');
    this.date.set('');
    this.formOpen.set(true);
  }

  protected async save(): Promise<void> {
    const text = this.summary().trim();
    if (!text) {
      this.toasts.warning('Say what changed.');
      return;
    }
    this.busy.set(true);
    try {
      await firstValueFrom(
        this.api.logChange({
          assetId: this.assetId(),
          kind: this.kind(),
          summary: text,
          occurredAtUtc: occurredAtFor(this.date()),
        }),
      );
      this.formOpen.set(false);
      this.toasts.success('Change logged.');
      await this.load(false);
    } catch (e) {
      this.toasts.error(readApiError(e, 'The change could not be logged.'));
    } finally {
      this.busy.set(false);
    }
  }
}
