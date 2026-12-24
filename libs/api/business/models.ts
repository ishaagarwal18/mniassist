export interface WorkspaceProfileDto {
  legalName?: string | null;
  tradeName?: string | null;
  gstin?: string | null;
  pan?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  phone?: string | null;
  email?: string | null;
  /** The GSTIN's first two digits, when there is a GSTIN. */
  stateCode?: string | null;
  /** Legal name and a full address are there: enough to issue documents. */
  isComplete: boolean;
}

export interface UpdateWorkspaceProfileInput {
  legalName: string;
  tradeName?: string | null;
  gstin?: string | null;
  pan?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  pincode: string;
  phone?: string | null;
  email?: string | null;
}

export interface CurrencyOptionDto {
  code: string;
  name: string;
  symbol: string;
  minorUnits: number;
}

export interface CurrencyRateDto {
  code: string;
  rate: number;
}

export interface WorkspaceCurrenciesDto {
  baseCurrency: string;
  enabled: string[];
  rates: CurrencyRateDto[];
  ratesUpdatedAtUtc?: string | null;
  catalog: CurrencyOptionDto[];
  missingRates: string[];
}

export interface UpdateWorkspaceCurrenciesInput {
  baseCurrency: string;
  enabled: string[];
  rates: CurrencyRateDto[];
}

export interface ConvertAmountInput {
  minorAmount: number;
  from: string;
  to: string;
}

export interface ConvertedAmountDto {
  from: string;
  to: string;
  minorAmount: number;
  convertedMinorAmount?: number | null;
}

export interface BillingDocumentSettingsDto {
  bankAccountName?: string | null;
  bankName?: string | null;
  bankBranch?: string | null;
  bankAddress?: string | null;
  bankAccountNumber?: string | null;
  bankIfsc?: string | null;
  bankSwift?: string | null;
  bankIban?: string | null;
  bankUpiId?: string | null;
  /** The bank details as printed, one "Label: value" line each: what a new document starts with. */
  bankDetailsText: string;
  quotationTerms?: string | null;
  proformaTerms?: string | null;
  invoiceTerms?: string | null;
}

export type UpdateBillingDocumentSettingsInput = Omit<
  BillingDocumentSettingsDto,
  'bankDetailsText'
>;

/** How a quotation, sales order or invoice looks as a PDF. The content is the same; the layout, colour and density change. */
export enum PrintTemplate {
  Classic = 0,
  Modern = 1,
  Compact = 2,
}

/** The documents that have a PDF look of their own. An invoice look also draws proforma invoices, credit and debit notes. */
export enum PrintDocumentKind {
  Quotation = 0,
  SalesOrder = 1,
  Invoice = 2,
}

export interface DocumentTemplateOptionDto {
  template: PrintTemplate;
  name: string;
  description: string;
}

export interface DocumentTemplatesDto {
  quotation: PrintTemplate;
  salesOrder: PrintTemplate;
  invoice: PrintTemplate;
  options: DocumentTemplateOptionDto[];
}

export type UpdateDocumentTemplatesInput = Omit<DocumentTemplatesDto, 'options'>;
