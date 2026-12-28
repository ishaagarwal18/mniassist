import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { EnquiryService } from '@autoreach/api/pipeline';
import type { EnquiryDto } from '@autoreach/api/pipeline/models';
import { EnquiryDetail, PipelineStore } from '@autoreach/core/services/pipeline.service';
import { ArState } from '@autoreach/ui';
import { ArSlot } from '@autoreach/ui/slot';
import { CRM_SLOT } from '../crm.slot';

/**
 * What the team already knows about this customer: their other enquiries, each opening to its notes and history and to the calls made
 * about it. Shown in the enquiry drawer under Notes & history, so whoever picks up a new enquiry sees the earlier ones.
 */
@Component({
  selector: 'ar-customer-history',
  imports: [ArSlot, ArState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3 class="ch__title">
      Earlier enquiries of {{ contactName() || 'this customer' }}
      @if (others().length) {
        <span class="ch__count">{{ others().length }}</span>
      }
    </h3>

    <ar-state
      [loading]="loading()"
      [error]="failed()"
      errorTitle="The customer's other enquiries could not be loaded."
      what="earlier enquiries"
      (retry)="reload()"
    >
      @for (e of others(); track e.id) {
        <div class="ch__item">
          <button
            type="button"
            class="ch__head"
            [attr.aria-expanded]="openId() === e.id"
            (click)="toggle(e)"
          >
            <span class="ch__ref" translate="no">{{ e.reference }}</span>
            <span class="ch__name" translate="no">{{ e.title || '(untitled)' }}</span>
            <span class="ch__stage">{{ e.stageName || '' }}</span>
            <span class="ch__when">{{ when(e.creationTime) }}</span>
          </button>

          @if (openId() === e.id) {
            <div class="ch__body">
              @if (detailLoading()) {
                <ar-state [loading]="true" what="" />
              } @else if (detail(); as d) {
                @if (d.requirement) {
                  <p class="ch__req">{{ d.requirement }}</p>
                }
                <h4 class="ch__sub">Notes and history</h4>
                <ol class="ch__events">
                  @for (ev of d.timeline; track $index) {
                    <li>
                      <strong>{{ ev.kind }}</strong>
                      @if (ev.by) {
                        <span class="ch__muted"> by {{ ev.by }}</span>
                      }
                      <span class="ch__muted"> · {{ when(ev.at) }}</span>
                      @if (ev.summary) {
                        <p class="ch__sum">{{ ev.summary }}</p>
                      }
                    </li>
                  } @empty {
                    <li class="ch__muted">Nothing recorded on this enquiry.</li>
                  }
                </ol>
                <h4 class="ch__sub">Calls</h4>
                <ar-slot
                  [slot]="slot"
                  panel="enquiry-calls"
                  [inputs]="{ enquiryId: e.id, contactId: contactId(), readonly: true }"
                />
              }
            </div>
          }
        </div>
      } @empty {
        <p class="ch__muted">No other enquiries from this customer.</p>
      }
    </ar-state>
  `,
  styleUrl: './customer-history.scss',
})
export class ArCustomerHistory {
  private readonly api = inject(EnquiryService);
  private readonly store = inject(PipelineStore);

  protected readonly slot = CRM_SLOT;

  /** The enquiry being looked at: left out of the list. */
  readonly enquiryId = input.required<string>();
  readonly contactId = input<string | undefined>(undefined);
  readonly contactName = input<string | undefined>(undefined);

  protected readonly others = signal<EnquiryDto[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly openId = signal<string | null>(null);
  protected readonly detail = signal<EnquiryDetail | null>(null);
  protected readonly detailLoading = signal(false);

  constructor() {
    effect(() => {
      const id = this.enquiryId();
      const contactId = this.contactId();
      untracked(() => void this.load(id, contactId));
    });
  }

  protected reload(): void {
    void this.load(this.enquiryId(), this.contactId());
  }

  private async load(id: string, contactId?: string): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    this.openId.set(null);
    this.detail.set(null);
    if (!contactId) {
      this.others.set([]);
      this.loading.set(false);
      return;
    }
    try {
      const page = await firstValueFrom(
        this.api.getList({
          contactId,
          maxResultCount: 100,
          sorting: 'creationTime desc',
        }),
      );
      if (id !== this.enquiryId()) return;
      this.others.set((page.items ?? []).filter((e) => e.contactId === contactId && e.id !== id));
    } catch {
      if (id === this.enquiryId()) this.failed.set(true);
    } finally {
      if (id === this.enquiryId()) this.loading.set(false);
    }
  }

  protected async toggle(e: EnquiryDto): Promise<void> {
    if (this.openId() === e.id) {
      this.openId.set(null);
      return;
    }
    this.openId.set(e.id!);
    this.detail.set(null);
    this.detailLoading.set(true);
    try {
      const d = await this.store.loadEnquiry(e.id!);
      if (this.openId() === e.id) this.detail.set(d);
    } catch {
      // the interceptor shows the reason
    } finally {
      if (this.openId() === e.id) this.detailLoading.set(false);
    }
  }

  protected when(iso?: string | Date | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? String(iso)
      : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
}
