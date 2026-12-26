import { PermissionService } from '@abp/ng.core';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { grantedPolicy } from '@autoreach/core/auth/permission';
import { PickerOption, PipelineStore } from '@autoreach/core/services/pipeline.service';
import { CurrencyStore } from '@autoreach/core/services/currency.store';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import type { ProductDto } from '@autoreach/api/library/product.service';
import { ArCatalogueItem } from './catalogue-item';
import { ItemRow, blankItem, itemsPayload } from './enquiry-items.logic';
import { LeadSource } from '@autoreach/api/pipeline';
import { ArBanner } from '@autoreach/ui/banner';
import { ArButton } from '@autoreach/ui/button';
import { ArCard } from '@autoreach/ui/card';
import { ArContactPicker } from '@autoreach/communication';
import { ProjectOptionDto, ProjectService } from '@autoreach/api/projects/project.service';
import {
  BLANK_ENQUIRY_DRAFT,
  EnquiryDraft,
  LEAD_SOURCES,
  parseEstimatedValueInPaise,
  validateEnquiryDraft,
} from './enquiry-form.logic';

/**
 * Modern, enterprise-grade New Enquiry creation form.
 * Enables quick intake of incoming deals, technical requirements attachment,
 * pipeline assignment, and commercial budget estimation.
 */
@Component({
  selector: 'ar-enquiry-form',
  imports: [ArTopbar, ArButton, ArCard, ArBanner, ArContactPicker, ArCatalogueItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enquiry-form.html',
  styleUrl: './enquiry-form.scss',
})
export class ArEnquiryForm implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly permissions = inject(PermissionService);
  private readonly toasts = inject(ToastService);
  private readonly pipelineStore = inject(PipelineStore);
  /** The workspace's base currency: what a deal's value is kept in. */
  protected readonly currency = inject(CurrencyStore);

  protected readonly canCreate = grantedPolicy('AutoReach.Enquiries.Create', this.permissions);

  protected readonly pipelines = this.pipelineStore.pipelines;
  protected readonly currentPipeline = this.pipelineStore.currentPipeline;
  protected readonly sources = LEAD_SOURCES;

  protected readonly contact = signal<PickerOption | null>(null);
  protected readonly draft = signal<EnquiryDraft>({ ...BLANK_ENQUIRY_DRAFT });
  /** The products the customer asked for. */
  protected readonly items = signal<ItemRow[]>([]);
  private nextItemKey = 1;

  protected addItem(): void {
    this.items.update((rows) => [...rows, blankItem(this.nextItemKey++)]);
  }

  protected removeItem(key: number): void {
    this.items.update((rows) => rows.filter((r) => r.key !== key));
  }

  protected setItem(
    key: number,
    field: 'name' | 'partNumber' | 'quantity' | 'unit',
    value: string,
  ): void {
    this.items.update((rows) => rows.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  }

  /** A catalogue part picked: its name, number and unit fill the row. */
  protected pickItem(key: number, p: ProductDto): void {
    this.items.update((rows) =>
      rows.map((r) =>
        r.key === key
          ? {
              ...r,
              name: p.name?.trim() ?? r.name,
              partNumber: p.partNumber?.trim() ?? '',
              unit: p.unit?.trim() || r.unit,
              productId: p.id ?? null,
            }
          : r,
      ),
    );
  }
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly touched = signal(false);

  private readonly projectsApi = inject(ProjectService);
  protected readonly canSeeProjects = grantedPolicy('AutoReach.Projects', this.permissions);
  protected readonly projects = signal<ProjectOptionDto[]>([]);
  protected readonly projectId = signal('');

  protected readonly selectedPipeline = computed(() => {
    const id = this.draft().pipelineId;
    return this.pipelines().find((p) => p.id === id) ?? this.currentPipeline();
  });

  /** Inline validation feedback */
  protected readonly contactError = computed(() => {
    if (!this.touched()) return null;
    return !this.draft().contactId ? 'Pick the contact this enquiry is for.' : null;
  });

  protected readonly titleError = computed(() => {
    if (!this.touched()) return null;
    const t = this.draft().title?.trim();
    if (!t) return 'Give the enquiry a short title.';
    if (t.length > 256) return 'Enquiry title cannot exceed 256 characters.';
    return null;
  });

  /** Formatted Indian currency preview */
  protected readonly formattedValuePreview = computed(() => {
    const val = this.draft().valueRupees;
    if (!val) return null;
    const num = Number(String(val).replace(/[^\d.]/g, ''));
    if (!num || isNaN(num) || num <= 0) return null;

    const base = this.currency.baseCurrency();
    const inrStr = new Intl.NumberFormat(base === 'INR' ? 'en-IN' : 'en', {
      style: 'currency',
      currency: base,
      maximumFractionDigits: 0,
    }).format(num);

    let suffix = '';
    if (base !== 'INR') {
      if (num >= 1_000_000) suffix = ` (${(num / 1_000_000).toFixed(2)}M)`;
      else if (num >= 1000) suffix = ` (${(num / 1000).toFixed(1)}k)`;
    } else if (num >= 10000000) {
      suffix = ` (${(num / 10000000).toFixed(2)} Cr)`;
    } else if (num >= 100000) {
      suffix = ` (${(num / 100000).toFixed(2)} Lakhs)`;
    } else if (num >= 1000) {
      suffix = ` (${(num / 1000).toFixed(1)}k)`;
    }

    return `${inrStr}${suffix}`;
  });

  ngOnInit(): void {
    const queryPipe = this.route.snapshot.queryParamMap.get('pipelineId');
    const activePipeId =
      queryPipe || this.pipelineStore.pipelineId() || this.pipelines()[0]?.id || '';

    const project = this.route.snapshot.queryParamMap.get('project');
    this.draft.update((d) => ({
      ...d,
      pipelineId: activePipeId,
      source: project ? LeadSource.Project : LeadSource.Manual,
    }));
    if (project) this.projectId.set(project);
    if (this.canSeeProjects()) {
      this.projectsApi
        .search(null)
        .subscribe({ next: (list) => this.projects.set(list), error: () => undefined });
    }
  }

  protected onContactPicked(option: PickerOption | null): void {
    this.contact.set(option);
    this.draft.update((d) => ({
      ...d,
      contactId: option?.id ?? '',
      contactLabel: option?.label ?? '',
    }));
    this.error.set(null);
  }

  protected patch<K extends keyof EnquiryDraft>(key: K, value: EnquiryDraft[K]): void {
    this.draft.update((d) => ({ ...d, [key]: value }));
    this.error.set(null);
  }

  protected patchSource(val: string): void {
    this.patch('source', Number(val) as LeadSource);
  }

  protected cancel(): void {
    void this.router.navigate(['/enquiries']);
  }

  protected async save(): Promise<void> {
    this.touched.set(true);
    const currentDraft = this.draft();
    const validationError = validateEnquiryDraft(currentDraft);

    if (validationError) {
      this.error.set(validationError);
      this.toasts.warning(validationError, 'Enquiry');
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    try {
      const estimatedValueInPaise = parseEstimatedValueInPaise(currentDraft.valueRupees);

      await this.pipelineStore.createEnquiry({
        contactId: currentDraft.contactId,
        pipelineId: currentDraft.pipelineId || undefined,
        source: currentDraft.source,
        title: currentDraft.title.trim(),
        requirement: currentDraft.requirement.trim() || undefined,
        estimatedValueInPaise,
        items: itemsPayload(this.items()),
        ...(this.projectId() ? { projectId: this.projectId() } : {}),
      });

      this.toasts.success(`Enquiry “${currentDraft.title.trim()}” created successfully.`);
      void this.router.navigate(['/enquiries']);
    } catch (e: unknown) {
      const msg = readApiError(e, 'The enquiry could not be created.');
      this.error.set(msg);
      this.toasts.error(msg, 'Enquiry');
    } finally {
      this.busy.set(false);
    }
  }
}
