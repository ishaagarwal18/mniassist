import { PagedAndSortedResultRequestDto, FullAuditedEntityDto, EntityDto } from '@abp/ng.core';
import type { PrintTemplate } from '@autoreach/api/business/models';
import { SalesOrderStatus } from './sales-enums';

export interface SalesOrderLineDto extends EntityDto<string> {
  /** The special price agreement line it is sold under, from the quote. */
  spaLineId?: string | null;
  salesOrderId: string;
  lineNumber: number;
  productId?: string;
  partNumber: string;
  description: string;
  hsnCode?: string;
  quantity: number;
  unitPriceInPaise: number;
  discountPercent: number;
  taxRateBasisPoints: number;
  lineTotalInPaise: number;
  dispatchedQuantity: number;
  invoicedQuantity: number;
  outstandingDispatch: number;
  outstandingInvoice: number;
}

export interface SalesOrderDto extends FullAuditedEntityDto<string> {
  /** ISO code the amounts are in. */
  currency: string;
  exchangeRate: number;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerAccountId?: string;
  customerAccountName?: string;
  customerPoNumber?: string;
  customerPoDate?: string;
  quotationId?: string;
  quotationReference?: string;
  status: SalesOrderStatus;
  /** Held: nothing is dispatched or invoiced against it until it is released. */
  onHold?: boolean;
  holdReason?: string | null;
  heldAtUtc?: string | null;
  paymentTermsDays?: number;
  deliveryTerms?: string;
  billingAddress?: string;
  shippingAddress?: string;
  orderDateUtc: string;
  expectedDeliveryDateUtc?: string;
  confirmedAtUtc?: string;
  cancelledAtUtc?: string;
  subtotalInPaise: number;
  discountInPaise: number;
  taxInPaise: number;
  grandTotalInPaise: number;
  notes?: string;
  internalNotes?: string;
  lines: SalesOrderLineDto[];
}

export interface CreateSalesOrderLineDto {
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

export interface CreateSalesOrderDto {
  /** Null is the workspace's base currency; an order from a quotation takes the quotation's. */
  currency?: string | null;
  orderNumber?: string;
  customerId: string;
  customerAccountId?: string;
  customerPoNumber?: string;
  customerPoDate?: string;
  quotationId?: string;
  paymentTermsDays?: number;
  deliveryTerms?: string;
  billingAddress?: string;
  shippingAddress?: string;
  orderDateUtc?: string;
  expectedDeliveryDateUtc?: string;
  discountInPaise: number;
  notes?: string;
  internalNotes?: string;
  lines: CreateSalesOrderLineDto[];
}

export interface UpdateSalesOrderDto {
  customerPoNumber?: string;
  customerPoDate?: string;
  paymentTermsDays?: number;
  deliveryTerms?: string;
  billingAddress?: string;
  shippingAddress?: string;
  expectedDeliveryDateUtc?: string;
  discountInPaise: number;
  notes?: string;
  internalNotes?: string;
  lines?: CreateSalesOrderLineDto[];
}

export interface CreateOrderFromQuotationDto {
  quotationId: string;
  customerPoNumber?: string;
  customerPoDate?: string;
  paymentTermsDays?: number;
  deliveryTerms?: string;
  /** The lines the customer accepted and how many of each; the order is made from these only. Omitted takes every line as quoted. */
  acceptedLines?: { lineId: string; quantity: number }[];
}

export interface GetSalesOrdersInput extends PagedAndSortedResultRequestDto {
  filter?: string;
  status?: SalesOrderStatus;
  customerId?: string;
  customerAccountId?: string;
}

export interface SendSalesOrderInput {
  sendOnWhatsApp: boolean;
  sendByEmail: boolean;
  extraEmails?: string[];
  /** The PDF look; omitted is the workspace's choice. */
  template?: PrintTemplate | null;
}

export interface SendSalesOrderResultDto {
  sentOnWhatsApp: boolean;
  whatsAppNote?: string | null;
  sentByEmail: boolean;
  emailNote?: string | null;
}

export interface BackorderLineDto {
  salesOrderId: string;
  orderNumber: string;
  customerName: string;
  onHold: boolean;
  orderDateUtc: string;
  expectedDeliveryDateUtc?: string | null;
  productId?: string | null;
  partNumber: string;
  description: string;
  /** Still to dispatch. */
  outstanding: number;
  /** What stock on hand can fill, after earlier orders took their share. */
  available: number;
  short: number;
}
