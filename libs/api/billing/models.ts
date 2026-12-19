import type { BillingCycle } from './billing-cycle.enum';
import type { PlanEdition } from './plan-edition.enum';
import type { SubscriptionPlan } from './subscription-plan.enum';
import type { EntityDto, PagedAndSortedResultRequestDto } from '@abp/ng.core';
import type { WalletTransactionType } from './wallet-transaction-type.enum';
import type { InvoiceState } from './invoice-state.enum';
import type { InvoiceLineKind } from './invoice-line-kind.enum';
import type { PricingCategory } from '../messaging/pricing-category.enum';

export interface AcknowledgeReconciliationDto {
  note?: string | null;
}

export interface BillingSummaryDto {
  periodStartUtc?: string;
  periodEndUtc?: string;
  usage?: UsageByCategoryDto[];
  totalBilledInPaise?: number;
  taxInPaise?: number;
  totalWithTaxInPaise?: number;
  freeMessageCount?: number;
  avoidedChargeInPaise?: number;
  plan?: SubscriptionPlan;
  subscriptionFeeInPaise?: number;
  currentPeriodEndUtc?: string | null;
}

export interface ChangePlanInput {
  plan?: SubscriptionPlan;
  /** A plan from PlanCatalogService.getOffered; wins over `plan`. */
  planId?: string | null;
  /** Cadence going forward; left out, the subscription keeps its cycle (a first plan is monthly). */
  cycle?: BillingCycle | null;
}

/** The dated quote shown before a plan is bought or changed (amounts in paise). */
export interface PlanChangeQuoteDto {
  currentPlanName?: string | null;
  selectedPlanName: string;
  currentCycle?: BillingCycle | null;
  cycle: BillingCycle;
  isFirstPaidPlan: boolean;
  isChange: boolean;
  /** A new term starts today (first paid plan or cadence switch): invoiced now and paid at checkout. */
  startsNewTerm: boolean;
  effectiveAtUtc: string;
  periodStartUtc: string;
  periodEndUtc: string;
  monthlyReferenceInPaise: number;
  periodFeeInPaise: number;
  annualSavingInPaise: number;
  totalDays: number;
  remainingDays: number;
  oldPlanCreditInPaise: number;
  newPlanChargeInPaise: number;
  netProrationInPaise: number;
  earlierPendingProrationInPaise: number;
  dueNowInPaise: number;
  nextInvoiceDateUtc: string;
  nextInvoicePlanFeeInPaise: number;
  nextInvoiceProrationInPaise: number;
  nextInvoiceTaxableInPaise: number;
  gstRateBasisPoints: number;
  isInterState?: boolean | null;
  placeOfSupplyStateCode?: string | null;
  cgstInPaise: number;
  sgstInPaise: number;
  igstInPaise: number;
  gstInPaise: number;
  roundOffInPaise: number;
  nextInvoiceTotalInPaise: number;
  renewalDateUtc: string;
  renewalTotalInPaise: number;
  /** Business profile fields to fill in before any plan change; empty when complete. */
  missingProfileFields: string[];
  /** False until the platform's GSTIN and legal name are set. */
  platformInvoicingReady: boolean;
}

export interface PlanUsageDto {
  plan?: SubscriptionPlan;
  /** Features and areas the host switched off for this workspace (names without the prefix), whatever its plan. */
  disabledFeatures?: string[];
  /** The plan on Platform › Plans the workspace is on, and its name. */
  planId?: string | null;
  planName?: string | null;
  /** Who the plan is made for; decides which menu the workspace sees. */
  edition?: PlanEdition;
  channelLimit?: number;
  channelsUsed?: number;
  seatLimit?: number;
  seatsUsed?: number;
  contactLimit?: number;
  contactsUsed?: number;
  features?: string[];
}

export interface ConfigureAutoTopUpInput {
  enabled?: boolean;
  amountInPaise?: number;
  thresholdInPaise?: number;
}

export interface CreditNoteDto {
  invoiceId?: string;
  reason: string;
}

export interface GenerateInvoiceDto {
  periodStartUtc?: string;
  periodEndUtc?: string;
  placeOfSupplyStateCode: string;
  customerGstin?: string | null;
  customerLegalName: string;
  customerAddress?: string | null;
}

export interface GetWalletTransactionsInput extends PagedAndSortedResultRequestDto {
  type?: WalletTransactionType | null;
  fromUtc?: string | null;
  toUtc?: string | null;
}

export interface InvoiceDto extends EntityDto<string> {
  number?: string;
  financialYear?: string;
  state?: InvoiceState;
  periodStartUtc?: string;
  periodEndUtc?: string;
  issuedAtUtc?: string | null;
  dueAtUtc?: string | null;
  paidAtUtc?: string | null;
  supplierGstin?: string;
  supplierLegalName?: string;
  customerGstin?: string | null;
  customerLegalName?: string;
  customerAddress?: string | null;
  placeOfSupplyStateCode?: string;
  isInterState?: boolean;
  reverseCharge?: boolean;
  taxableValueInPaise?: number;
  cgstInPaise?: number;
  sgstInPaise?: number;
  igstInPaise?: number;
  roundOffInPaise?: number;
  totalInPaise?: number;
  currencyCode?: string;
  creditsInvoiceId?: string | null;
  creditedByInvoiceId?: string | null;
  notes?: string | null;
  lines?: InvoiceLineDto[];
}

export interface InvoiceLineDto extends EntityDto<string> {
  lineNumber?: number;
  kind?: InvoiceLineKind;
  description?: string;
  hsnOrSacCode?: string;
  quantity?: number;
  unitPriceInPaise?: number;
  taxableValueInPaise?: number;
  gstRateBasisPoints?: number;
  taxInPaise?: number;
  totalInPaise?: number;
  usagePeriodLabel?: string | null;
}

export interface InvoiceListRequestDto extends PagedAndSortedResultRequestDto {
  state?: InvoiceState | null;
  fromUtc?: string | null;
  toUtc?: string | null;
}

export interface MetaBilledFigureDto {
  /** Paid messages on the invoice line (Meta bills per message since 1 July 2025). */
  messageCount?: number;
  /** Only for statements from before per-message pricing. */
  conversationCount?: number;
  costInPaise?: number;
}

export interface RateCardDto extends EntityDto<string> {
  countryCode?: string;
  category?: PricingCategory;
  metaRateInPaise?: number;
  sellRateInPaise?: number;
  marginInPaise?: number;
  effectiveFromUtc?: string;
  effectiveToUtc?: string | null;
}

export interface RateHistoryDto {
  countryCode?: string;
  category?: PricingCategory;
  points?: RateHistoryPointDto[];
  currentRateInPaise?: number;
  nextChangeFromUtc?: string | null;
  nextRateInPaise?: number | null;
}

export interface RateHistoryPointDto {
  effectiveFromUtc?: string;
  effectiveToUtc?: string | null;
  rateInPaise?: number;
  changeInPaise?: number;
  changePercent?: number;
  isCurrent?: boolean;
}

export interface ReconciliationRunDto extends EntityDto<string> {
  channelId?: string;
  channelDisplayNumber?: string | null;
  periodStartUtc?: string;
  periodEndUtc?: string;
  runAtUtc?: string;
  source?: string;
  ourConversationCount?: number;
  metaConversationCount?: number;
  /** True for runs in paid messages; older runs compared conversations. */
  countsMessages?: boolean;
  ourMessageCount?: number;
  metaMessageCount?: number;
  ourCostInPaise?: number;
  metaCostInPaise?: number;
  costVarianceInPaise?: number;
  costVarianceBasisPoints?: number;
  toleranceBasisPoints?: number;
  withinTolerance?: boolean;
  needsAttention?: boolean;
  acknowledgedAtUtc?: string | null;
  acknowledgedByName?: string | null;
  acknowledgementNote?: string | null;
  variances?: ReconciliationVarianceDto[];
}

export interface ReconciliationVarianceDto extends EntityDto<string> {
  category?: PricingCategory;
  ourCount?: number;
  metaCount?: number;
  ourCostInPaise?: number;
  metaCostInPaise?: number;
  costVarianceInPaise?: number;
  countVariance?: number;
  likelyCause?: string | null;
}

export interface RunReconciliationDto {
  channelId?: string;
  periodStartUtc?: string;
  periodEndUtc?: string;
  /** Keyed by the category's name (Marketing, Utility, Authentication). */
  metaFigures?: Partial<Record<keyof typeof PricingCategory, MetaBilledFigureDto>>;
  source: string;
  toleranceBasisPoints?: number | null;
}

export interface SubscriptionDto extends EntityDto<string> {
  plan?: SubscriptionPlan;
  monthlyFeeInPaise?: number;
  includedAgentSeats?: number;
  startedAtUtc?: string;
  currentPeriodEndUtc?: string;
  endedAtUtc?: string | null;
  isTrial?: boolean;
  taxRateBasisPoints?: number;
  cycle?: BillingCycle;
  /** Set when the change started a new term: the invoice issued for it, to pay now. */
  issuedInvoiceId?: string | null;
  issuedInvoiceTotalInPaise?: number | null;
}

export interface UsageByCategoryDto {
  category?: PricingCategory;
  messageCount?: number;
  metaCostInPaise?: number;
  billedInPaise?: number;
}

export interface WalletDto extends EntityDto<string> {
  balanceInPaise?: number;
  lowBalanceThresholdInPaise?: number;
  autoTopUpEnabled?: boolean;
  autoTopUpAmountInPaise?: number;
  lastTopUpAtUtc?: string | null;
  isLow?: boolean;
  /** M13-2: how far below zero sending may go, and balance plus that. */
  graceOverdraftInPaise?: number;
  availableInPaise?: number;
  estimatedDaysRemaining?: number | null;
  /** When per-message charges start, while still ahead; until then delivered messages are recorded but not charged. */
  chargesStartOnUtc?: string | null;
  /** A card is saved for automatic top-ups. */
  hasCard?: boolean;
  /** `Visa •••• 4242`. */
  cardLabel?: string | null;
  /** Saved with the platform's test keys: only charged while those are in use. */
  cardTestMode?: boolean;
  cardSavedAtUtc?: string | null;
  autoTopUpLastAttemptUtc?: string | null;
  /** Failed automatic charges in a row; at three, automatic top-up switches itself off. */
  autoTopUpFailures?: number;
  autoTopUpLastError?: string | null;
  /** The most one automatic top-up may charge (₹15,000). */
  maxAutoTopUpInPaise?: number;
  /** An automatic charge was made and its answer has not arrived yet. */
  autoTopUpWaiting?: boolean;
}

export interface WalletTransactionDto extends EntityDto<string> {
  type?: WalletTransactionType;
  amountInPaise?: number;
  balanceAfterInPaise?: number;
  reference?: string | null;
  description?: string | null;
  occurredAtUtc?: string;
}

export interface CreateUpdateRateCardDto {
  countryCode: string;
  category?: PricingCategory;
  metaRateInPaise?: number;
  sellRateInPaise?: number;
  effectiveFromUtc?: string;
}
