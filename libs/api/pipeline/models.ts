import type { IRemoteStreamContent } from '../volo/abp/content/models';
import type { AssetDocumentKind } from './asset-document-kind.enum';
import type { MachineCriticality } from './installed-component.service';
import type { AssetActionKind } from './asset-action-kind.enum';
import type { AssetHealthSignal } from './asset-health-signal.enum';
import type { AssetHealthBand } from './asset-health-band.enum';
import type { AssetNodeKind } from './asset-node-kind.enum';
import type { AssetEventKind } from './asset-event-kind.enum';
import type { SalesPeriodKind } from './sales-period-kind.enum';
import type { ForecastChanceBasis } from './forecast-chance-basis.enum';
import type { ForecastValueSource } from './forecast-value-source.enum';
import type { LeadRotationMode } from './lead-rotation-mode.enum';
import type { DealScoreBand } from './deal-score-band.enum';
import type { LeadSource } from './lead-source.enum';
import type { EnquiryStage } from './enquiry-stage.enum';
import type {
  EntityDto,
  FullAuditedEntityDto,
  PagedAndSortedResultRequestDto,
  PagedResultRequestDto,
} from '@abp/ng.core';
import type { EnquiryEventKind } from './enquiry-event-kind.enum';
import type { QuotationState } from './quotation-state.enum';
import type { QuotePriceSource } from './quote-price-source.enum';
import type { ReminderState } from './reminder-state.enum';
import type { ReminderKind } from './reminder-kind.enum';
import type { LostReasonCategory } from './lost-reason-category.enum';

export interface CreateUpdateEnquiryDto {
  contactId?: string;
  pipelineId?: string | null;
  source?: LeadSource;
  sourceRef?: string | null;
  title?: string | null;
  requirement?: string | null;
  ownerUserId?: string | null;
  estimatedValueInPaise?: number | null;
  expectedCloseDate?: string | null;
  attributes?: Record<string, string>;
  /** The products asked for. Omitted leaves them as they are; a list (even empty) replaces them. */
  items?: EnquiryItemDto[];
  /** Links the enquiry to a project. Empty never unlinks one. */
  projectId?: string | null;
}

export interface CreateUpdateInstalledAssetDto {
  contactId?: string;
  description: string;
  serialNumber?: string | null;
  partNumber?: string | null;
  make?: string | null;
  model?: string | null;
  siteName?: string | null;
  siteCity?: string | null;
  commissionedOn?: string | null;
  warrantyEndsOn?: string | null;
  amcEndsOn?: string | null;
  calibrationDueOn?: string | null;
  preventiveMaintenanceIntervalDays?: number | null;
  /** Service is also due every this many run hours. */
  serviceIntervalHours?: number | null;
  /** The current AMC term's value in paise, before GST — the renewal quote starts from it. */
  amcValueInPaise?: number | null;
  /** AMC term in months; empty means twelve. */
  amcTermMonths?: number | null;
}

export interface CreateUpdateQuotationDto {
  /** ISO code the quotation is made in. Null is the workspace's base currency. */
  currency?: string | null;
  /** The typed prices include GST, which is then not shown. Null keeps what the quotation has (off when new). */
  pricesIncludeGst?: boolean | null;
  /** Null takes the workspace's on a new quotation and leaves them as they are on an update; blank prints none. */
  bankDetails?: string | null;
  termsAndConditions?: string | null;
  /** Null on a new quotation means a manual one for `contactId`: the API opens an enquiry behind it. */
  enquiryId?: string | null;
  contactId?: string | null;
  /** What a manual quotation is for: the title of the enquiry opened behind it. */
  title?: string | null;
  priceListId?: string | null;
  lines?: CreateUpdateQuotationLineDto[];
  taxRateBasisPoints?: number;
}

export interface CreateUpdateQuotationLineDto {
  order?: number;
  partNumber?: string | null;
  description: string;
  quantity?: number;
  unit?: string;
  unitPriceInPaise?: number;
  discountBasisPoints?: number;
  useCataloguePrice?: boolean;
  taxRateBasisPoints?: number | null;
  keepPricing?: boolean;
  /** Kept from the saved line: it still has to be priced before the quotation is issued. */
  mustBePriced?: boolean;
  /** The special price agreement line the price came from. */
  spaLineId?: string | null;
  priceSource?: QuotePriceSource;
  priceListId?: string | null;
  listPriceInPaise?: number | null;
}

export interface EnquiryBoardColumnDto {
  stage?: EnquiryStage;
  stageId?: string;
  stageName?: string;
  count?: number;
  totalValueInPaise?: number;
  cards?: EnquiryDto[];
}

export interface EnquiryItemDto {
  order?: number;
  partNumber?: string | null;
  description?: string;
  quantity?: number;
  unit?: string | null;
  productId?: string | null;
}

export interface EnquiryDetailDto extends EnquiryDto {
  /** The products the customer asked for, in order. */
  items?: EnquiryItemDto[];
  timeline?: EnquiryEventDto[];
  quotations?: QuotationDto[];
  scoreFactors?: EnquiryScoreFactorDto[];
  /** The machine this enquiry renews the AMC of, when it came from the Renewal Desk. */
  renewalOf?: RenewalAssetDto | null;
}

export interface RenewalAssetDto {
  installedAssetId: string;
  description: string;
  serialNumber?: string | null;
  siteName?: string | null;
  amcEndsOn?: string | null;
}

export interface EnquiryScoreFactorDto {
  key?: string;
  points?: number;
  max?: number;
  note?: string;
}

export interface EnquiryDto extends FullAuditedEntityDto<string> {
  reference?: string;
  contactId?: string;
  contactDisplayName?: string | null;
  contactCompanyName?: string | null;
  conversationId?: string | null;
  stage?: EnquiryStage;
  pipelineId?: string | null;
  pipelineName?: string | null;
  stageId?: string | null;
  stageName?: string | null;
  source?: LeadSource;
  sourceRef?: string | null;
  title?: string | null;
  requirement?: string | null;
  ownerUserId?: string | null;
  ownerUserName?: string | null;
  estimatedValueInPaise?: number | null;
  expectedCloseDate?: string | null;
  stageChangedAtUtc?: string | null;
  daysInStage?: number;
  score?: number | null;
  scoreBand?: DealScoreBand | null;
  lostReason?: string | null;
  lostCategory?: LostReasonCategory;
  wonReason?: string | null;
  attributes?: Record<string, string>;
  projectId?: string | null;
  projectName?: string | null;
  lostToCompetitorBrandId?: string | null;
  lostToCompetitorBrandName?: string | null;
}

export interface EnquiryEventDto extends EntityDto<string> {
  kind?: EnquiryEventKind;
  occurredAtUtc?: string;
  byUserId?: string | null;
  byUserName?: string | null;
  summary?: string | null;
  payloadJson?: string | null;
}

export interface GetEnquiryBoardInput {
  pipelineId?: string | null;
  ownerUserId?: string | null;
  source?: LeadSource | null;
  openOnly?: boolean;
}

export interface GetEnquiryListInput extends PagedAndSortedResultRequestDto {
  stage?: EnquiryStage | null;
  pipelineId?: string | null;
  ownerUserId?: string | null;
  contactId?: string | null;
  filter?: string | null;
}

export interface GetInstalledAssetListInput extends PagedAndSortedResultRequestDto {
  contactId?: string | null;
  filter?: string | null;
  includeRetired?: boolean;
}

export interface GetQuotationListInput extends PagedAndSortedResultRequestDto {
  state?: QuotationState | null;
  enquiryId?: string | null;
  filter?: string | null;
}

export interface GetReminderListInput extends PagedAndSortedResultRequestDto {
  state?: ReminderState | null;
  kind?: ReminderKind | null;
  fromUtc?: string | null;
  toUtc?: string | null;
}

export interface InstalledAssetDto extends FullAuditedEntityDto<string> {
  contactId?: string;
  contactDisplayName?: string | null;
  serialNumber?: string | null;
  partNumber?: string | null;
  description?: string;
  make?: string | null;
  model?: string | null;
  siteName?: string | null;
  siteCity?: string | null;
  commissionedOn?: string | null;
  warrantyEndsOn?: string | null;
  amcEndsOn?: string | null;
  calibrationDueOn?: string | null;
  preventiveMaintenanceIntervalDays?: number | null;
  /** Service is also due every this many run hours. */
  serviceIntervalHours?: number | null;
  lastServicedOn?: string | null;
  isRetired?: boolean;
  amcValueInPaise?: number | null;
  amcTermMonths?: number | null;
  /** How much the machine stopping costs the customer (MachineCriticality: 0 low, 1 medium, 2 high). */
  criticality?: number;
  /** When the component list was last checked against the machine. */
  componentsCheckedOn?: string | null;
  /** Where the machine's latest AMC renewal stands (RenewalStatus), when the Renewal Desk tracks one. */
  renewalStatus?: number | null;
  renewalEndsOn?: string | null;
  nextDueKind?: ReminderKind | null;
  nextDueOn?: string | null;
}

export interface IssueQuotationInput {
  validUntilUtc?: string;
  /** Issue although a special price ends before the quote, or its quantity is over what is left. */
  acceptSpaWarnings?: boolean;
  sendOnWhatsApp?: boolean;
  templateId?: string | null;
  /** Email the PDF to each recipient's address and to `extraEmails`. */
  sendByEmail?: boolean;
  /** The quotation's contact and/or other contacts of the same account. Empty is the quotation's own contact. */
  recipientContactIds?: string[] | null;
  extraEmails?: string[] | null;
}

export interface MoveEnquiryInput {
  stageId?: string | null;
  stage?: EnquiryStage;
  note?: string | null;
  lostCategory?: LostReasonCategory | null;
  /** When lost to a competitor: the brand that won. */
  competitorBrandId?: string | null;
}

export interface PlanRemindersInput {
  templateId?: string;
  horizonDays?: number;
  leadDays?: number[];
}

export interface QuotationDto extends FullAuditedEntityDto<string> {
  /** ISO code the amounts are in. */
  currency: string;
  /** Units of the base currency one unit of `currency` was worth when the quotation was made. */
  exchangeRate: number;
  /** GST is not charged on a quotation in a foreign currency. */
  isTaxFree: boolean;
  /** The prices on the lines already include GST, which is then not shown (rupees only). */
  pricesIncludeGst?: boolean;
  /** Where to pay, and the terms: copies of the workspace's made with the quotation, as edited on it. */
  bankDetails?: string | null;
  termsAndConditions?: string | null;
  /** The total written out. */
  amountInWords: string;
  /** Only on the response to issuing: whether it went to the customer on WhatsApp, and what happened. */
  sentOnWhatsApp?: boolean | null;
  whatsAppNote?: string | null;
  /** Only on the response to issuing with email: whether every email went, and what happened to each. */
  sentByEmail?: boolean | null;
  emailNote?: string | null;
  reference?: string;
  enquiryId?: string;
  contactId?: string;
  state?: QuotationState;
  revisionNumber?: number;
  subtotalInPaise?: number;
  taxRateBasisPoints?: number;
  taxInPaise?: number;
  totalInPaise?: number;
  taxBreakdown?: QuotationTaxLineDto[];
  issuedAtUtc?: string | null;
  validUntilUtc?: string | null;
  decidedAtUtc?: string | null;
  cadenceStepsCompleted?: number;
  lastFollowUpAtUtc?: string | null;
  nextFollowUpAtUtc?: string | null;
  daysSinceIssue?: number;
  lostReason?: string | null;
  priceListId?: string | null;
  lines?: QuotationLineDto[];
}

export interface QuotationLineDto extends EntityDto<string> {
  order?: number;
  partNumber?: string | null;
  description?: string;
  quantity?: number;
  unit?: string;
  unitPriceInPaise?: number;
  discountBasisPoints?: number;
  lineTotalInPaise?: number;
  productId?: string | null;
  priceSource?: QuotePriceSource;
  priceListId?: string | null;
  listPriceInPaise?: number | null;
  taxRateBasisPoints?: number | null;
  /** Written at ₹0 for a person to price; the quotation can't be issued until it is. */
  mustBePriced?: boolean;
  /** The special price agreement line the price came from. */
  spaLineId?: string | null;
}

export interface QuotationTaxLineDto {
  rateBasisPoints?: number;
  netInPaise?: number;
  taxInPaise?: number;
}

export interface ReminderDto extends EntityDto<string> {
  kind?: ReminderKind;
  contactId?: string;
  contactDisplayName?: string | null;
  installedAssetId?: string | null;
  assetDescription?: string | null;
  templateId?: string;
  dueAtUtc?: string;
  leadDays?: number;
  state?: ReminderState;
  sentAtUtc?: string | null;
  haltReason?: string | null;
}

export interface PipelineStageDto {
  id?: string;
  name?: string;
  order?: number;
  bucket?: EnquiryStage;
  isFixed?: boolean;
  enquiryCount?: number;
}

export interface SalesPipelineDto {
  id?: string;
  name?: string;
  isDefault?: boolean;
  enquiryCount?: number;
  stages?: PipelineStageDto[];
}

export interface CreateSalesPipelineInput {
  name: string;
  copyStagesFromPipelineId?: string | null;
}

export interface UpdateSalesPipelineInput {
  name: string;
}

export interface DeleteSalesPipelineInput {
  moveEnquiriesToPipelineId?: string | null;
}

export interface SavePipelineStageInput {
  name: string;
  bucket?: EnquiryStage;
  position?: number | null;
}

export interface ReorderPipelineStagesInput {
  stageIds: string[];
}

export interface DeletePipelineStageInput {
  moveEnquiriesToStageId?: string | null;
}

export interface MoveEnquiryToPipelineInput {
  pipelineId: string;
  stageId?: string | null;
}

export interface LeadRotationMemberDto {
  userId?: string;
  userName?: string;
  name?: string | null;
  isActive?: boolean;
  isPaused?: boolean;
  weight?: number;
  maxOpenDeals?: number | null;
  openDeals?: number;
  atCap?: boolean;
}

export interface LeadRotationDto {
  pipelineId?: string;
  isEnabled?: boolean;
  mode?: LeadRotationMode;
  sources?: LeadSource[];
  assignContact?: boolean;
  emailAssignee?: boolean;
  members?: LeadRotationMemberDto[];
  nextUserId?: string | null;
}

export interface LeadRotationMemberInput {
  userId: string;
  isPaused: boolean;
  weight: number;
  maxOpenDeals?: number | null;
}

export interface SaveLeadRotationInput {
  isEnabled: boolean;
  mode: LeadRotationMode;
  sources: LeadSource[];
  assignContact: boolean;
  emailAssignee: boolean;
  members: LeadRotationMemberInput[];
}

export interface GetSalesForecastInput {
  kind?: SalesPeriodKind;
  periodStart?: string | null;
  pipelineId?: string | null;
  ownerUserId?: string | null;
}

export interface ForecastOwnerDto {
  ownerUserId?: string | null;
  ownerName?: string;
  targetInPaise?: number;
  closedInPaise?: number;
  commitInPaise?: number;
  expectedInPaise?: number;
  bestCaseInPaise?: number;
  openDeals?: number;
  attainment?: number | null;
  projectedAttainment?: number | null;
  gapInPaise?: number;
}

export interface ForecastDealDto {
  enquiryId?: string;
  reference?: string;
  title?: string | null;
  contactName?: string | null;
  ownerName?: string;
  stage?: EnquiryStage;
  valueInPaise?: number;
  weightedInPaise?: number;
  expectedClose?: string;
  valueSource?: ForecastValueSource;
  quotationReference?: string | null;
  chancePercent?: number;
  chanceBasis?: ForecastChanceBasis;
}

export interface StageChanceDto {
  stage?: EnquiryStage;
  configuredPercent?: number;
  effectivePercent?: number;
  sample?: number;
  basis?: ForecastChanceBasis;
}

export interface StageWeightsDto {
  new: number;
  qualified: number;
  siteVisit: number;
  quoted: number;
  negotiation: number;
}

export interface SalesForecastDto {
  kind?: SalesPeriodKind;
  periodStart?: string;
  periodEnd?: string;
  label?: string;
  previousPeriodStart?: string;
  nextPeriodStart?: string;
  team?: ForecastOwnerDto;
  owners?: ForecastOwnerDto[];
  deals?: ForecastDealDto[];
  unscheduledDeals?: number;
  unscheduledValueInPaise?: number;
  overdueDeals?: number;
  overdueValueInPaise?: number;
  unvaluedDeals?: number;
  fiscalYearStartMonth?: number;
  weights?: StageWeightsDto;
  learnFromHistory?: boolean;
  chances?: StageChanceDto[];
}

export interface GetSalesQuotasInput {
  kind?: SalesPeriodKind;
  periodStart?: string | null;
}

export interface SalesQuotaDto {
  id?: string;
  userId?: string | null;
  ownerName?: string;
  kind?: SalesPeriodKind;
  periodStart?: string;
  targetInPaise?: number;
}

export interface SetSalesQuotaInput {
  userId?: string | null;
  kind: SalesPeriodKind;
  periodStart: string;
  targetInPaise: number;
}

export interface PipelineWeightsDto {
  pipelineId: string;
  weights: StageWeightsDto;
}

export interface SalesForecastSettingsDto {
  fiscalYearStartMonth: number;
  weights: StageWeightsDto;
  learnFromHistory: boolean;
  pipelineWeights: PipelineWeightsDto[];
}

export interface GetForecastHistoryInput {
  kind?: SalesPeriodKind;
  periodStart?: string | null;
  ownerUserId?: string | null;
}

export interface ForecastPointDto {
  date?: string;
  targetInPaise?: number;
  closedInPaise?: number;
  commitInPaise?: number;
  expectedInPaise?: number;
  bestCaseInPaise?: number;
  openDeals?: number;
}

export interface ForecastAccuracyDto {
  label?: string;
  periodStart?: string;
  targetInPaise?: number;
  expectedAtStartInPaise?: number | null;
  expectedAtMidpointInPaise?: number | null;
  actualInPaise?: number;
  midpointError?: number | null;
}

export interface ForecastHistoryDto {
  label?: string;
  points?: ForecastPointDto[];
  changeOverDays?: number | null;
  expectedChangeInPaise?: number | null;
  closedChangeInPaise?: number | null;
  accuracy?: ForecastAccuracyDto[];
}

export interface AmcImportProblemDto {
  line: number;
  serialNumber?: string | null;
  problem: string;
}

export interface AmcImportResultDto {
  dryRun: boolean;
  rows: number;
  updated: number;
  unchanged: number;
  problems: AmcImportProblemDto[];
}

export interface ApplySiteBackfillInput {
  keys?: string[];
}

export interface AssetNodeDto {
  id?: string;
  siteId?: string;
  parentId?: string | null;
  name?: string;
  kind?: AssetNodeKind;
  sortOrder?: number;
  machineCount?: number;
}

export interface AssetSiteDto {
  id?: string;
  accountId?: string | null;
  accountName?: string | null;
  name?: string;
  city?: string | null;
  address?: string | null;
  geoLat?: number | null;
  geoLng?: number | null;
  nodeCount?: number;
  machineCount?: number;
  averageHealth?: number | null;
  atRiskMachines?: number;
}

export interface AssetSiteMachineDto {
  id?: string;
  nodeId?: string | null;
  description?: string;
  serialNumber?: string | null;
  make?: string | null;
  model?: string | null;
  isRetired?: boolean;
}

export interface AssetSiteTreeDto {
  site?: AssetSiteDto;
  nodes?: AssetNodeDto[];
  machines?: AssetSiteMachineDto[];
}

export interface CreateAssetNodeDto {
  siteId?: string;
  parentId?: string | null;
  name: string;
  kind?: AssetNodeKind;
}

export interface CreateUpdateAssetSiteDto {
  accountId?: string | null;
  name: string;
  city?: string | null;
  address?: string | null;
  geoLat?: number | null;
  geoLng?: number | null;
}

export interface GetAssetSiteListInput extends PagedResultRequestDto {
  filter?: string | null;
  accountId?: string | null;
}

export interface MoveAssetNodeInput {
  parentId?: string | null;
  position?: number | null;
}

export interface PlaceAssetInput {
  assetId?: string;
  siteId?: string | null;
  nodeId?: string | null;
}

export interface SiteBackfillProposalDto {
  key?: string;
  accountId?: string | null;
  accountName?: string | null;
  name?: string;
  city?: string | null;
  machineCount?: number;
  spellings?: string[];
}

export interface SiteBackfillResultDto {
  sitesCreated?: number;
  machinesPlaced?: number;
}

export interface UpdateAssetNodeDto {
  name: string;
  kind?: AssetNodeKind;
}

export interface AssetEventDto {
  id?: string;
  assetId?: string;
  componentId?: string | null;
  kind?: AssetEventKind;
  occurredAtUtc?: string;
  summary?: string;
  sourceType?: string | null;
  sourceId?: string | null;
  userId?: string | null;
  userName?: string | null;
}

export interface GetAssetTimelineInput extends PagedResultRequestDto {
  assetId: string;
  kind?: AssetEventKind | null;
}

export interface LogAssetChangeInput {
  assetId: string;
  kind?: AssetEventKind;
  summary: string;
  componentId?: string | null;
  occurredAtUtc?: string | null;
}

export interface GetAssetTwinInput {
  assetId: string;
}

export interface AssetTwinOverviewDto {
  assetId?: string;
  description?: string;
  criticality?: MachineCriticality;
  score?: number | null;
  band?: AssetHealthBand | null;
  computedAtUtc?: string;
  deductions?: HealthDeductionDto[];
  nextActions?: NextActionDto[];
  dates?: AssetKeyDatesDto;
  runHours?: number | null;
  runHoursRecordedOn?: string | null;
  /** Run hours left before the hours interval is reached (negative when past it). */
  hoursToService?: number | null;
}

export interface HealthDeductionDto {
  signal?: AssetHealthSignal;
  points?: number;
}

export interface NextActionDto {
  kind?: AssetActionKind;
  priority?: number;
  relatedId?: string | null;
}

export interface AssetKeyDatesDto {
  warrantyEndsOn?: string | null;
  amcEndsOn?: string | null;
  calibrationDueOn?: string | null;
  lastServicedOn?: string | null;
  nextPmOn?: string | null;
}

export interface AssetHealthSettingsDto {
  discontinued?: number;
  endOfSupport?: number;
  partsCap?: number;
  openBreakdown?: number;
  breakdown?: number;
  breakdownCap?: number;
  pmOverdue?: number;
  calibrationOverdue?: number;
  noCover?: number;
  componentsUnchecked?: number;
  /** Points off while any live tag is past its critical line (telemetry). */
  activeAlarm?: number;
  goodFrom?: number;
  watchFrom?: number;
}

export interface GetAssetDocumentsInput {
  assetId: string;
}

export interface DownloadAssetDocumentInput {
  documentId: string;
}

export interface AssetDocumentDto {
  id?: string;
  assetId?: string;
  kind?: AssetDocumentKind;
  name?: string;
  version?: number;
  isLatest?: boolean;
  contentType?: string;
  sizeBytes?: number;
  note?: string | null;
  uploadedByUserId?: string | null;
  uploadedByName?: string | null;
  uploadedAtUtc?: string;
  /** The customer can download it from the re-order portal. */
  sharedWithCustomer?: boolean;
}

export interface UploadAssetDocumentInput {
  assetId: string;
  kind?: AssetDocumentKind;
  name?: string | null;
  note?: string | null;
  file: IRemoteStreamContent;
}

export interface GetSiteSummaryInput {
  siteId: string;
}

export interface AssetSiteSummaryDto {
  siteId?: string;
  name?: string;
  city?: string | null;
  accountName?: string | null;
  machines?: number;
  scored?: number;
  averageHealth?: number | null;
  good?: number;
  watch?: number;
  atRisk?: number;
  atRiskParts?: number;
  migrationValueInPaise?: number;
  amcCovered?: number;
  amcCoverPercent?: number;
  /** Machines with a live reading past its critical line right now. */
  machinesInAlarm?: number;
  /** Service tickets opened by a telemetry alarm and still open. */
  openAlarmTickets?: number;
  machineRows?: AssetSiteSummaryMachineDto[];
}

export interface AssetSiteSummaryMachineDto {
  id?: string;
  description?: string;
  make?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  score?: number | null;
  band?: AssetHealthBand | null;
  amcEndsOn?: string | null;
  criticalTags?: number;
  openAlarmTickets?: number;
}
