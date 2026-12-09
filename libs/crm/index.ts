/** Public API of the crm module. Other modules import from '@autoreach/crm' only. */
export { fromLocalInput, toLocalInput } from './activities/activity-logic';
export { serverFieldErrors } from './forms/form-logic';
export { ArBillSpaPanel } from './oem/bill-spa-panel';
export { ArInvoiceSpaPanel } from './oem/invoice-spa-panel';
export { ArCatalogueItem, CatalogueSearch } from './pipeline/catalogue-item';
export { ArMachineDocuments } from './pipeline/machine/machine-documents';
export { ArMachineOverview } from './pipeline/machine/machine-overview';
export { ArMachineTimeline } from './pipeline/machine/machine-timeline';
export { savePdf } from './pipeline/machine/machine-qr.logic';
export { parseLeadDays } from './pipeline/plan-reminders-dialog';
export { ArSalesCustomer } from './pipeline/sales-customer';
export type { SalesCustomerChoice } from './pipeline/sales-customer';
export { EMPTY_PARTY, defaultShipIndex, shipToText } from './pipeline/sales-party';
export type { SalesParty, ShipToOption } from './pipeline/sales-party';
export {
  parseRupees,
  readSession,
  rupees,
  sessionKeyFor,
  writeSession,
} from './reorder/reorder-logic';
