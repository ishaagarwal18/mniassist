import { ArPoolNumbersCard } from './pool-numbers-card';
import { PermissionService } from '@abp/ng.core';
import { CommonModule, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  ResellerNumberDto,
  ResellerNumberStatus,
  ResellerNumberType,
  SimBindingStatus,
  TelecomEntityClassification,
  TelecomKycStatus,
} from '@autoreach/api/channels';
import { rxResource } from '@angular/core/rxjs-interop';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { TelecomStore } from '@autoreach/core/services/telecom.store';
import { TelecomService } from '@autoreach/api/channels/telecom.service';
import { firstValueFrom } from 'rxjs';
import { TenantDto, TenantService } from '@autoreach/api/tenant-management';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArBanner, ArButton, ArChip, ArDialog, ArIcon } from '@autoreach/ui';
import { readApiError } from '@autoreach/core/util/api-error';
import {
  STANDING_TEXT,
  auditStanding,
  checkPassed,
  entityStanding,
} from './telecom-compliance.logic';

type ActiveTab = 'inventory' | 'telecom-entity';

@Component({
  selector: 'ar-telecom',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ArTopbar,
    ArBanner,
    ArButton,
    ArChip,
    ArIcon,
    NgTemplateOutlet,
    ArPoolNumbersCard,
    ArDialog,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './telecom.html',
  styleUrl: './telecom.scss',
})
export class ArTelecom {
  protected readonly store = inject(TelecomStore);
  private readonly permissions = inject(PermissionService);
  private readonly toasts = inject(ToastService);
  private readonly currentUser = inject(CurrentUserService);
  private readonly tenantApi = inject(TenantService);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly telecomApi = inject(TelecomService);
  private readonly router = inject(Router, { optional: true });

  protected readonly mode = (this.route?.snapshot?.data?.['mode'] as string | undefined) ?? 'list';
  protected readonly isPage = this.mode !== 'list';

  protected readonly pageTitle = computed(() => {
    switch (this.mode) {
      case 'new':
        return 'Add number to inventory';
      case 'settings':
        return 'Telecom settings';
      case 'allocate':
        return 'Allocate number';
      case 'release':
        return 'Release number';
      case 'audit':
        return 'Compliance audit report';
      default:
        return 'Telecom & Reseller Numbers';
    }
  });

  /** Only the host chooses which workspace gets a number; a workspace allocates to itself. */
  protected readonly isHost = computed(() => this.currentUser.isHost());
  private readonly tenantsResource = rxResource({
    params: () => (this.isHost() ? { host: true } : undefined),
    stream: () => this.tenantApi.getList({ maxResultCount: 1000, sorting: 'name' }),
    defaultValue: { totalCount: 0, items: [] as TenantDto[] },
  });
  protected readonly tenants = computed<readonly TenantDto[]>(
    () => this.tenantsResource.value().items,
  );
  protected readonly draftTenantId = signal('');

  protected readonly canManage = grantedPolicy('AutoReach.Telecom.Manage', this.permissions);
  protected readonly canResell = grantedPolicy('AutoReach.Telecom.ResellNumbers', this.permissions);

  protected readonly activeTab = signal<ActiveTab>('inventory');

  // Dialog signals
  protected readonly addNumberDialogOpen = signal(false);
  protected readonly allocateDialogOpen = signal(false);
  protected readonly releaseDialogOpen = signal(false);
  protected readonly editSettingsDialogOpen = signal(false);
  protected readonly auditDialogOpen = signal(false);
  protected readonly selectedNumber = signal<ResellerNumberDto | null>(null);

  // Add Number form drafts
  protected readonly draftE164 = signal('+91 ');
  protected readonly draftCountryCode = signal('+91');
  protected readonly draftNationalNumber = signal('');
  protected readonly draftCarrier = signal('Tata Teleservices');
  protected readonly draftType = signal<ResellerNumberType>(ResellerNumberType.VirtualDid);
  protected readonly draftRentalInr = signal(499);
  protected readonly draftSetupInr = signal(0);
  protected readonly draftNotes = signal('');

  // Allocate form drafts
  protected readonly draftTenantName = signal('');
  protected readonly draftVerifiedName = signal('');

  // Release form drafts
  protected readonly draftReleaseReason = signal('Customer requested contract termination');
  protected readonly draftQuarantineDays = signal(30);

  // Settings form drafts
  protected readonly draftLegalName = signal('');
  protected readonly draftClassification = signal<TelecomEntityClassification>(
    TelecomEntityClassification.VirtualNetworkOperator,
  );
  protected readonly draftDotReg = signal('');
  protected readonly draftDltId = signal('');
  protected readonly draftTmId = signal('');
  protected readonly draftPrimaryTsp = signal('');
  protected readonly draftSecondaryTsp = signal('');
  protected readonly draftInterconnect = signal('');
  protected readonly draftCtsoName = signal('');
  protected readonly draftCtsoEmail = signal('');
  protected readonly draftCtsoPhone = signal('');
  protected readonly draftCtsoDesignation = signal('');
  protected readonly draftAuditNotes = signal('');
  /** The compliance declarations, as the user ticks them; nothing is assumed true. */
  protected readonly draftDecl = signal({
    simBindingEnforced: false,
    antiSpoofingAuditPassed: false,
    lawfulInterceptionLogging: false,
    metaTechProviderAgreementSigned: false,
    prohibitionOfDisposableNumbersAcknowledged: false,
  });

  protected patchDecl(key: keyof ReturnType<typeof this.draftDecl>, value: boolean): void {
    this.draftDecl.update((d) => ({ ...d, [key]: value }));
  }

  // ---- KYC ----------------------------------------------------------------------------------------
  protected readonly kyc = signal<{
    id: string;
    e164: string;
    status: TelecomKycStatus;
    documentRef: string;
    notes: string;
  } | null>(null);

  protected openKyc(n: {
    id?: string;
    e164: string;
    kycStatus: TelecomKycStatus;
    notes?: string | null;
  }): void {
    if (!n.id) return;
    this.kyc.set({
      id: n.id,
      e164: n.e164,
      status: n.kycStatus,
      documentRef: '',
      notes: n.notes ?? '',
    });
  }

  protected patchKyc(
    change: Partial<{ status: TelecomKycStatus; documentRef: string; notes: string }>,
  ): void {
    this.kyc.update((k) => (k ? { ...k, ...change } : k));
  }

  protected async saveKyc(): Promise<void> {
    const k = this.kyc();
    if (!k) return;
    if (k.status === TelecomKycStatus.Verified && !k.documentRef.trim()) {
      this.toasts.warning('Add the document the KYC was verified against.', 'KYC');
      return;
    }
    try {
      await this.store.updateKyc(k.id, {
        status: k.status,
        documentRef: k.documentRef.trim() || undefined,
        notes: k.notes.trim() || undefined,
      });
      this.toasts.success(`KYC for ${k.e164} saved.`, 'KYC');
      this.kyc.set(null);
    } catch (err: unknown) {
      this.toasts.error(readApiError(err, 'The KYC could not be saved.'), 'KYC');
    }
  }

  // Enums for template usage
  protected readonly ResellerNumberStatus = ResellerNumberStatus;
  protected readonly ResellerNumberType = ResellerNumberType;
  protected readonly TelecomEntityClassification = TelecomEntityClassification;
  protected readonly TelecomKycStatus = TelecomKycStatus;
  protected readonly STANDING_TEXT = STANDING_TEXT;
  protected readonly auditStanding = auditStanding;
  protected readonly checkPassed = checkPassed;
  /** The entity's standing for the tab badge, from its saved settings and last audit. */
  protected readonly standing = computed(() => entityStanding(this.store.settings()));

  protected simBindingText(s: SimBindingStatus): string {
    switch (s) {
      case SimBindingStatus.Compliant:
        return 'Compliant';
      case SimBindingStatus.AuthorizedCarrierAllocation:
        return 'Carrier allocated';
      case SimBindingStatus.PendingVerification:
        return 'Pending verification';
      default:
        return 'Non-compliant';
    }
  }
  protected readonly SimBindingStatus = SimBindingStatus;

  protected readonly subtitle = computed(() => {
    const k = this.store.kpis();
    return `${k.total} managed numbers · ${k.allocated} allocated to workspaces · ${k.available} available in pool`;
  });

  constructor() {
    if (this.mode === 'new') {
      this.openAddNumberDialog();
    } else if (this.mode === 'settings') {
      this.openEditSettingsDialog();
    } else if (this.mode === 'audit') {
      void this.runAudit();
    } else if (this.mode === 'allocate' || this.mode === 'release') {
      const id = this.route?.snapshot?.paramMap?.get('id');
      if (id) void this.openFromLink(id, this.mode);
    }
  }

  /**
   * A link (or a refresh) to /allocate/:id or /release/:id: the list may not have loaded yet, so the
   * number is read on its own (GET telecom/{id}/number) when it is not in the list already.
   */
  private async openFromLink(id: string, mode: 'allocate' | 'release'): Promise<void> {
    let num = this.store.rawNumbers().find((x: ResellerNumberDto) => x.id === id);
    if (!num) {
      try {
        num = await firstValueFrom(this.telecomApi.getNumber(id, { skipHandleError: true }));
      } catch (e: unknown) {
        this.toasts.error(readApiError(e, 'That number could not be found.'));
        return;
      }
    }
    if (mode === 'allocate') this.openAllocateDialog(num);
    else this.openReleaseDialog(num);
  }

  protected goAddNumber(): void {
    if (this.router) void this.router.navigate(['/channels/telecom/new']);
    else this.openAddNumberDialog();
  }

  protected goSettings(): void {
    if (this.router) void this.router.navigate(['/channels/telecom/settings']);
    else this.openEditSettingsDialog();
  }

  protected goAllocate(n: ResellerNumberDto): void {
    if (this.router && n.id) void this.router.navigate(['/channels/telecom/allocate', n.id]);
    else this.openAllocateDialog(n);
  }

  protected goRelease(n: ResellerNumberDto): void {
    if (this.router && n.id) void this.router.navigate(['/channels/telecom/release', n.id]);
    else this.openReleaseDialog(n);
  }

  protected goAudit(): void {
    if (this.router) void this.router.navigate(['/channels/telecom/audit']);
    else void this.runAudit();
  }

  protected close(): void {
    this.addNumberDialogOpen.set(false);
    this.allocateDialogOpen.set(false);
    this.releaseDialogOpen.set(false);
    this.editSettingsDialogOpen.set(false);
    this.auditDialogOpen.set(false);
    this.selectedNumber.set(null);
    if (this.isPage && this.router) {
      void this.router.navigate(['/channels/telecom']);
    }
  }

  // Lifecycle & Dialog Openers
  protected openAddNumberDialog(): void {
    this.draftNationalNumber.set('');
    this.draftE164.set('+91 ');
    this.draftRentalInr.set(499);
    this.draftSetupInr.set(0);
    this.draftNotes.set('');
    this.addNumberDialogOpen.set(true);
  }

  protected onNationalNumberInput(val: string): void {
    const clean = val.replace(/\D/g, '').slice(0, 10);
    this.draftNationalNumber.set(clean);
    this.draftE164.set(clean ? `+91 ${clean}` : '+91 ');
  }

  protected async submitAddNumber(): Promise<void> {
    const nat = this.draftNationalNumber().trim();
    if (nat.length < 10) {
      this.toasts.warning('Please enter a valid 10-digit number.', 'Invalid phone number');
      return;
    }

    try {
      await this.store.addNumber({
        e164: `+91 ${nat}`,
        countryCode: '+91',
        nationalNumber: nat,
        tspCarrier: this.draftCarrier(),
        numberType: this.draftType(),
        monthlyRentalPaise: Math.round(this.draftRentalInr() * 100),
        setupFeePaise: Math.round(this.draftSetupInr() * 100),
        notes: this.draftNotes() || undefined,
      });
      this.toasts.success(`Number +91 ${nat} added to reseller inventory.`, 'Number added');
      this.close();
    } catch (err: any) {
      this.toasts.error(
        readApiError(
          err,
          'The number could not be added. Check the 10-digit number and try again.',
        ),
        'Number not added',
      );
    }
  }

  protected openAllocateDialog(n: ResellerNumberDto): void {
    this.selectedNumber.set(n);
    this.draftTenantName.set('');
    this.draftTenantId.set('');
    this.draftVerifiedName.set(n.verifiedName ?? '');
    this.allocateDialogOpen.set(true);
  }

  protected async submitAllocate(): Promise<void> {
    const num = this.selectedNumber();
    if (!num || !num.id) return;
    const host = this.isHost();
    const tenantId = this.draftTenantId();
    const tenant = host
      ? (this.tenants().find((t) => t.id === tenantId)?.name ?? this.draftTenantName().trim())
      : 'your workspace';
    if (host && !tenantId) {
      this.toasts.warning(
        'Choose the workspace this number is allocated to.',
        'Workspace required',
      );
      return;
    }

    try {
      await this.store.allocate(num.id, {
        tenantId: host && tenantId ? tenantId : undefined,
        tenantName: tenant,
        verifiedName: this.draftVerifiedName().trim() || undefined,
      });
      this.toasts.success(
        `Number ${num.e164} allocated to ${tenant} with active KYC.`,
        'Number Allocated',
      );
      this.close();
    } catch (err: any) {
      this.toasts.error(
        readApiError(
          err,
          'The number could not be given to this workspace. It may already be in use; refresh the list and try again.',
        ),
        'Number not assigned',
      );
    }
  }

  protected openReleaseDialog(n: ResellerNumberDto): void {
    this.selectedNumber.set(n);
    this.draftReleaseReason.set('Normal release to cooling-off pool');
    this.draftQuarantineDays.set(30);
    this.releaseDialogOpen.set(true);
  }

  protected async submitRelease(): Promise<void> {
    const num = this.selectedNumber();
    if (!num || !num.id) return;

    try {
      await this.store.release(num.id, {
        reason: this.draftReleaseReason(),
        quarantineDays: this.draftQuarantineDays(),
      });
      this.toasts.info(
        `Number ${num.e164} moved to quarantine cooling-off (${this.draftQuarantineDays()} days).`,
        'Number Released',
      );
      this.close();
    } catch (err: any) {
      this.toasts.error(
        readApiError(err, 'The number could not be released. Refresh the list and try again.'),
        'Number not released',
      );
    }
  }

  protected openEditSettingsDialog(): void {
    const s = this.store.settings();
    this.draftLegalName.set(s.legalEntityName ?? '');
    this.draftClassification.set(s.classification);
    this.draftDotReg.set(s.dotRegistrationNumber ?? '');
    this.draftDltId.set(s.dltPrincipalEntityId ?? '');
    this.draftTmId.set(s.telemarketerId ?? '');
    this.draftPrimaryTsp.set(s.primaryTspCarrier ?? '');
    this.draftSecondaryTsp.set(s.secondaryTspCarrier ?? '');
    this.draftInterconnect.set(s.interconnectPoint ?? '');
    this.draftCtsoName.set(s.ctsoName ?? '');
    this.draftCtsoEmail.set(s.ctsoEmail ?? '');
    this.draftCtsoPhone.set(s.ctsoPhone ?? '');
    this.draftCtsoDesignation.set(s.ctsoDesignation ?? '');
    this.draftAuditNotes.set(s.auditNotes ?? '');
    this.draftDecl.set({
      simBindingEnforced: !!s.simBindingEnforced,
      antiSpoofingAuditPassed: !!s.antiSpoofingAuditPassed,
      lawfulInterceptionLogging: !!s.lawfulInterceptionLogging,
      metaTechProviderAgreementSigned: !!s.metaTechProviderAgreementSigned,
      prohibitionOfDisposableNumbersAcknowledged: !!s.prohibitionOfDisposableNumbersAcknowledged,
    });
    this.editSettingsDialogOpen.set(true);
  }

  protected async submitSettings(): Promise<void> {
    if (!this.draftLegalName().trim() || !this.draftDotReg().trim() || !this.draftDltId().trim()) {
      this.toasts.warning('Please fill in all mandatory legal entity fields.', 'Incomplete form');
      return;
    }

    try {
      await this.store.updateSettings({
        legalEntityName: this.draftLegalName().trim(),
        classification: this.draftClassification(),
        dotRegistrationNumber: this.draftDotReg().trim(),
        dltPrincipalEntityId: this.draftDltId().trim(),
        telemarketerId: this.draftTmId().trim(),
        primaryTspCarrier: this.draftPrimaryTsp().trim(),
        secondaryTspCarrier: this.draftSecondaryTsp().trim() || undefined,
        interconnectPoint: this.draftInterconnect().trim() || undefined,
        ctsoName: this.draftCtsoName().trim(),
        ctsoEmail: this.draftCtsoEmail().trim(),
        ctsoPhone: this.draftCtsoPhone().trim(),
        ctsoDesignation: this.draftCtsoDesignation().trim(),
        ...this.draftDecl(),
        auditNotes: this.draftAuditNotes().trim() || undefined,
      });
      this.toasts.success('Telecom entity profile updated successfully.', 'Settings Saved');
      this.close();
    } catch (err: any) {
      this.toasts.error(
        readApiError(
          err,
          'The telecom registration details were not saved. Check the entity ID and try again.',
        ),
        'Not saved',
      );
    }
  }

  protected async runAudit(): Promise<void> {
    try {
      const res = await this.store.runAudit();
      this.toasts.success(
        `Audit complete: ${res.simBoundCount}/${res.totalInventoryCount} numbers compliant with telecom identifier rules.`,
        'Audit Passed',
      );
      this.auditDialogOpen.set(true);
    } catch (err: any) {
      this.toasts.error(
        readApiError(err, 'The compliance check did not run. Try again in a minute.'),
        'Check not run',
      );
    }
  }

  // Tone Helpers
  protected statusTone(s: ResellerNumberStatus): 'good' | 'amber' | 'bad' | 'neutral' {
    switch (s) {
      case ResellerNumberStatus.Allocated:
        return 'good';
      case ResellerNumberStatus.Available:
        return 'amber';
      case ResellerNumberStatus.Reserved:
        return 'neutral';
      case ResellerNumberStatus.Quarantined:
      case ResellerNumberStatus.Suspended:
        return 'bad';
    }
  }

  protected statusLabel(s: ResellerNumberStatus): string {
    switch (s) {
      case ResellerNumberStatus.Available:
        return 'Available in Pool';
      case ResellerNumberStatus.Allocated:
        return 'Allocated to Tenant';
      case ResellerNumberStatus.Reserved:
        return 'Reserved';
      case ResellerNumberStatus.Quarantined:
        return 'In Quarantine';
      case ResellerNumberStatus.Suspended:
        return 'Suspended';
    }
  }

  protected typeLabel(t: ResellerNumberType): string {
    switch (t) {
      case ResellerNumberType.VirtualDid:
        return 'Virtual DID (SIP Trunk)';
      case ResellerNumberType.SimBoundMobile:
        return 'SIM-Bound Hardware Mobile';
      case ResellerNumberType.TollFree:
        return '1800 Enterprise Toll-Free';
      case ResellerNumberType.LandlineDid:
        return 'Fixed Landline DID';
    }
  }

  protected classificationLabel(c: TelecomEntityClassification): string {
    switch (c) {
      case TelecomEntityClassification.VirtualNetworkOperator:
        return 'Virtual Network Operator (VNO - Access Authorization)';
      case TelecomEntityClassification.TelecomIdentifierUserEntity:
        return 'Telecom Identifier User Entity (TIUE)';
      case TelecomEntityClassification.DltPrincipalEntity:
        return 'DLT Principal Entity (TRAI Commercial Communications)';
      case TelecomEntityClassification.RegisteredTelemarketer:
        return 'Registered Telemarketer (TRAI RTM Aggregator)';
      case TelecomEntityClassification.TechProviderBsp:
        return 'Meta Authorized Tech Provider / BSP';
    }
  }

  protected formatCurrency(inr: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(inr);
  }

  protected when(iso?: string): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
}
