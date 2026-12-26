import { PagedAndSortedResultRequestDto, FullAuditedEntityDto, EntityDto } from '@abp/ng.core';
import type { PrintTemplate } from '@autoreach/api/business/models';
import { SalesInvoiceKind, SalesInvoiceStatus, SalesPaymentMode } from './sales-enums';

export interface SalesInvoiceLineDto extends EntityDto<string> {
  /** The special price agreement line it is sold under, from the quote. */
  spaLineId?: string | null;
  salesInvoiceId: string;
  lineNumber: number;
  productId?: string;
  partNumber: string;
  description: string;
  hsnCode?: string;
  quantity: number;
  unitPriceInPaise: number;
  discountPercent: number;
  taxableAmountInPaise: number;
  taxRateBasisPoints: number;
  cgstRateBasisPoints: number;
  sgstRateBasisPoints: number;
  igstRateBasisPoints: number;
  cgstAmountInPaise: number;
  sgstAmountInPaise: number;
  igstAmountInPaise: number;
  lineTotalInPaise: number;
}

export interface SalesInvoicePaymentDto extends EntityDto<string> {
  salesInvoiceId: string;
  paymentDateUtc: string;
  amountInPaise: number;
  paymentMode: SalesPaymentMode;
  referenceNumber?: string;
  remarks?: string;
}

export interface SendSalesInvoiceInput {
  sendOnWhatsApp: boolean;
  sendByEmail: boolean;
  /** Who gets it: the customer or other contacts of the same account. Empty is the invoice's own customer. */
  contactIds?: string[];
  extraEmails?: string[];
  /** The PDF look; omitted is the workspace's choice. */
  template?: PrintTemplate | null;
}

export interface SalesInvoiceDto extends FullAuditedEntityDto<string> {
  /** Only on the answer to issuing: what happened to stock, when there is something to say. */
  stockNote?: string | null;
  /** ISO code the amounts are in, and the rate to the base currency fixed when it was made. */
  currency: string;
  exchangeRate: number;
  /** Milestone billing: its milestone, the advance and retention taken off, and what is payable now. */
  billingMilestoneId?: string | null;
  billingMilestoneName?: string | null;
  billingPlanOrderId?: string | null;
  advanceAdjustedInPaise?: number;
  retentionHeldInPaise?: number;
  netPayableInPaise?: number;
  invoiceNumber: string;
  kind: SalesInvoiceKind;
  status: SalesInvoiceStatus;
  /** A credit note for goods sent back: issuing it puts its product lines back into stock. */
  goodsReturned?: boolean;
  originalInvoiceId?: string;
  originalInvoiceNumber?: string;
  salesOrderId?: string;
  salesOrderNumber?: string;
  deliveryChallanId?: string;
  deliveryChallanNumber?: string;
  customerId: string;
  customerName: string;
  customerAccountId?: string;
  customerAccountName?: string;
  customerGstin?: string;
  billingAddress?: string;
  shippingAddress?: string;
  placeOfSupplyStateCode?: string;
  isInterState: boolean;
  issueDateUtc: string;
  dueDateUtc: string;
  subtotalInPaise: number;
  discountInPaise: number;
  cgstInPaise: number;
  sgstInPaise: number;
  igstInPaise: number;
  totalTaxInPaise: number;
  grandTotalInPaise: number;
  paidAmountInPaise: number;
  balanceDueInPaise: number;
  irn?: string;
  qrCodeData?: string;
  eWayBillNumber?: string;
  notes?: string;
  termsAndConditions?: string;
  /** Where to pay: a copy of the workspace's bank details made with the invoice, as edited on it. */
  bankDetails?: string | null;
  /** GST is not charged on billing in a foreign currency. */
  isTaxFree: boolean;
  /** The grand total written out. */
  amountInWords: string;
  lines: SalesInvoiceLineDto[];
  payments: SalesInvoicePaymentDto[];
}

export interface CreateSalesInvoiceLineDto {
  /** The special price agreement line it is sold under, from the quote. */
  spaLineId?: string | null;
  productId?: string;
  partNumber: string;
  description: string;
  hsnCode?: string;
  quantity: number;
  unitPriceInPaise: number;
  discountPercent: number;
  taxRateBasisPoints: number;
}

export interface CreateSalesInvoiceDto {
  /** Null is the workspace's base currency. An invoice that follows an order or an invoice takes that one's. */
  currency?: string | null;
  billingMilestoneId?: string | null;
  advanceAdjustedInPaise?: number;
  retentionHeldInPaise?: number;
  invoiceNumber?: string;
  kind?: SalesInvoiceKind;
  /** On a credit note: the goods were sent back, so issuing it puts its product lines back into stock. */
  goodsReturned?: boolean;
  originalInvoiceId?: string;
  salesOrderId?: string;
  deliveryChallanId?: string;
  customerId: string;
  customerAccountId?: string;
  customerGstin?: string;
  billingAddress?: string;
  shippingAddress?: string;
  placeOfSupplyStateCode?: string;
  isInterState: boolean;
  issueDateUtc?: string;
  dueDateUtc?: string;
  discountInPaise: number;
  irn?: string;
  qrCodeData?: string;
  eWayBillNumber?: string;
  notes?: string;
  termsAndConditions?: string;
  /** Null takes the workspace's; blank prints none. Not used on credit and debit notes. */
  bankDetails?: string | null;
  lines: CreateSalesInvoiceLineDto[];
}

export interface RecordSalesInvoicePaymentDto {
  amountInPaise: number;
  paymentMode: SalesPaymentMode;
  referenceNumber?: string;
  paymentDateUtc?: string;
  remarks?: string;
}

export interface GetSalesInvoicesInput extends PagedAndSortedResultRequestDto {
  filter?: string;
  status?: SalesInvoiceStatus;
  kind?: SalesInvoiceKind;
  customerId?: string;
  salesOrderId?: string;
  /** Every invoice for the account's contacts. */
  customerAccountId?: string;
}
