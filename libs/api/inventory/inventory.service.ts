import { Rest, RestService } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

export type StockKeptIn = 'NotTracked' | 'AutoReach' | 'Erp';
/** How stock that leaves is costed. */
export type CostingMethod = 'WeightedAverage' | 'Fifo' | 'Standard';
export type StockMovementKind =
  | 'Opening'
  | 'Receipt'
  | 'Issue'
  | 'Adjustment'
  | 'Count'
  | 'TransferOut'
  | 'TransferIn'
  | 'QuarantineIn'
  | 'QuarantineOut'
  | 'BinMove';

/** Stock moved between two locations. */
export interface StockTransferInput {
  productId: string;
  fromLocationId: string;
  toLocationId: string;
  quantity: number;
  reason?: string | null;
  lots?: { number: string; quantity: number; expiresOn?: string | null }[] | null;
}

export interface InventorySettingsDto {
  keptIn: StockKeptIn;
  defaultLocationId?: string | null;
  issueOnWin: boolean;
  /** How stock that leaves is costed unless the part has its own method. */
  defaultCostingMethod?: CostingMethod;
  /** Goods receipt notes put what they receive into stock, set aside until inspected. */
  postGoodsReceipts?: boolean;
  /** Adjustments and counts worth more than this, in paise, wait for approval. Null: none do. Zero: all do. */
  adjustmentApprovalLimitInPaise?: number | null;
  /** Purchase orders worth more than this, in paise, wait for approval before they go out. Null: none do. Zero: all do. */
  purchaseApprovalLimitInPaise?: number | null;
  /** Days ahead a batch counts as expiring soon. */
  expiryAlertDays?: number;
  /** Counting rhythm in days for class A parts (B twice, C four times that); null: no schedule. */
  countEveryDays?: number | null;
  /** Whoever raised a requisition, purchase order or adjustment cannot approve it. */
  separateApprovals?: boolean;
  /** Stock movements post vouchers to the ledger. */
  postLedger?: boolean;
  stockAccountId?: string | null;
  goodsReceivedAccountId?: string | null;
  costOfSalesAccountId?: string | null;
  stockAdjustmentAccountId?: string | null;
  priceVarianceAccountId?: string | null;
  /** Read-only: an ERP connection is syncing, so keeping stock here too means two records. */
  erpSyncOn?: boolean;
  /** Read-only: the workspace has the re-order portal add-on. */
  included?: boolean;
}

export type LocationKind = 'Warehouse' | 'Store' | 'Transit' | 'Scrap' | 'Returns';

export interface StockLocationDto {
  id: string;
  name: string;
  isActive: boolean;
  kind?: LocationKind;
}

export interface CountDueDto {
  productId: string;
  partNumber: string;
  description: string;
  class: string;
  lastCountedUtc?: string | null;
  everyDays: number;
  overdueDays: number;
}

export interface StockLevelDto {
  locationId: string;
  locationName: string;
  onHand: number;
  reserved: number;
  available: number;
  minLevel?: number | null;
  isLow: boolean;
  /** Set aside: on hand but not available to sell. */
  quarantine?: number;
  maxLevel?: number | null;
  /** Overrides the safety stock planning works out. */
  safetyStock?: number | null;
  /** On hand above the maximum level. */
  isOver?: boolean;
  /** The bin the part is normally kept in here. */
  binId?: string | null;
  binCode?: string | null;
  /** How much of this part each bin holds here. */
  bins?: { binId: string; code: string; onHand: number }[];
  /** On hand that has no bin yet. */
  unbinned?: number;
}

export interface StockItemDto {
  productId: string;
  partNumber: string;
  name: string;
  unit: string;
  onHand: number;
  reserved: number;
  available: number;
  isLow: boolean;
  /** None, Batch or Serial. */
  tracking?: StockTracking;
  /** Still to arrive on sent purchase orders. */
  onOrder?: number;
  /** Moving average cost per unit, in paise. */
  averageCostInPaise?: number | null;
  /** What the stock is worth: its cost layers when costed first in, first out, else on hand at the average. */
  valueInPaise?: number | null;
  /** Dispatched on transfer orders and not yet received. */
  inTransit?: number;
  /** The fixed cost per unit, in paise, for standard costing. */
  standardCostInPaise?: number | null;
  /** The method this part is costed by. */
  costingMethod?: CostingMethod;
  /** True when the part has its own method rather than following the workspace. */
  costingMethodIsOwn?: boolean;
  locations: StockLevelDto[];
}

export type AdjustmentState = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

/** An adjustment or count that waited for approval. */
export interface StockAdjustmentDto {
  projectRef?: string | null;
  id: string;
  number: string;
  productId: string;
  partNumber: string;
  productName: string;
  locationId: string;
  locationName: string;
  /** The change in on hand (a count: the difference it found). */
  quantity: number;
  isCount: boolean;
  reason: string;
  lotNumber?: string | null;
  binCode?: string | null;
  /** What the change is worth at cost, in paise. */
  valueImpactInPaise: number;
  state: AdjustmentState;
  createdAtUtc: string;
  requestedByUserId?: string | null;
  decidedByUserId?: string | null;
  decidedAtUtc?: string | null;
  decisionNote?: string | null;
}

export type CycleCountScope = 'Everything' | 'ClassA' | 'ClassB' | 'ClassC' | 'Chosen';
export type CycleCountState = 'Counting' | 'Posted' | 'Cancelled';

export interface CycleCountLineDto {
  id: string;
  productId: string;
  partNumber: string;
  description: string;
  systemQuantity: number;
  countedQuantity?: number | null;
  /** Posted, Waiting for approval, No difference or Not counted. */
  outcome?: string | null;
}

export interface CycleCountDto {
  id: string;
  number: string;
  name?: string | null;
  locationId: string;
  locationName: string;
  scope: CycleCountScope;
  state: CycleCountState;
  createdAtUtc: string;
  postedAtUtc?: string | null;
  lines: CycleCountLineDto[];
}

export interface StockBinDto {
  id: string;
  locationId: string;
  locationName: string;
  code: string;
  zone?: string | null;
  aisle?: string | null;
  rack?: string | null;
  shelf?: string | null;
  maxCapacity?: number | null;
  isActive: boolean;
  /** Units of all parts in the bin. */
  onHand?: number;
  /** Holds more than its capacity. */
  isOver?: boolean;
}

/** One part in one bin. */
export interface StockBinContentDto {
  binId: string;
  binCode: string;
  locationId: string;
  locationName: string;
  productId: string;
  partNumber: string;
  name: string;
  onHand: number;
}

export interface SaveStockBinInput {
  locationId: string;
  code: string;
  zone?: string | null;
  aisle?: string | null;
  rack?: string | null;
  shelf?: string | null;
  maxCapacity?: number | null;
  isActive?: boolean;
}

export type TransferOrderState = 'Requested' | 'InTransit' | 'Received' | 'Cancelled';

export interface TransferOrderLineDto {
  id: string;
  productId: string;
  partNumber: string;
  description: string;
  quantity: number;
  receivedQuantity: number;
  /** Dispatched and not yet received. */
  inTransit: number;
  /** Batch or serial numbers sent. */
  lots: string[];
}

export interface TransferOrderDto {
  id: string;
  number: string;
  fromLocationId: string;
  fromLocationName: string;
  toLocationId: string;
  toLocationName: string;
  state: TransferOrderState;
  note?: string | null;
  /** When it is expected to arrive. */
  expectedOn?: string | null;
  createdAtUtc: string;
  dispatchedAtUtc?: string | null;
  receivedAtUtc?: string | null;
  lines: TransferOrderLineDto[];
}

export interface CreateTransferOrderInput {
  fromLocationId: string;
  toLocationId: string;
  note?: string | null;
  expectedOn?: string | null;
  lines: { productId: string; quantity: number }[];
}

/** What is left of one receipt, at the cost it came in at (parts costed first in, first out). */
export interface StockCostLayerDto {
  id: string;
  locationId: string;
  locationName: string;
  receivedAtUtc: string;
  initialQuantity: number;
  remainingQuantity: number;
  unitCostInPaise: number;
  valueInPaise: number;
  /** Receipt, Opening, Transfer, Return or Adjustment. */
  source: string;
  /** The batch or serial number this layer came in as. */
  lotNumber?: string | null;
}

export type StockTracking = 'None' | 'Batch' | 'Serial';

export interface StockLotDto {
  id: string;
  productId: string;
  partNumber: string;
  locationId: string;
  locationName: string;
  kind: 'Batch' | 'Serial';
  number: string;
  expiresOn?: string | null;
  expired: boolean;
  onHand: number;
  receivedAtUtc: string;
  manufacturedOn?: string | null;
  warrantyUntil?: string | null;
  /** A batch that expires within the alert days. */
  expiringSoon?: boolean;
  warrantyExpired?: boolean;
  status?: 'InStock' | 'Issued';
}

export interface ErpStockDto {
  itemCode: string;
  itemName?: string | null;
  warehouse?: string | null;
  onHand: number;
  committed: number;
  available: number;
  /** The catalogue part with this part number; null when the item isn't in the catalogue. */
  productId?: string | null;
  productName?: string | null;
  syncedAtUtc: string;
}

export interface ErpStockReadDto {
  rows: number;
  matched: number;
  error?: string | null;
  anyConnection: boolean;
}

export interface StockLotLine {
  number: string;
  /** For a batch; a serial is always 1. */
  quantity: number;
  expiresOn?: string | null;
}

export interface StockMovementDto {
  id: string;
  productId: string;
  partNumber: string;
  locationId: string;
  locationName: string;
  kind: StockMovementKind;
  quantity: number;
  onHandAfter: number;
  reason?: string | null;
  quotationId?: string | null;
  occurredAtUtc: string;
  creatorId?: string | null;
  /** The batch or serial number moved, for a tracked part. */
  lotNumber?: string | null;
  /** What each unit was worth when it moved, in paise. */
  unitCostInPaise?: number | null;
  purchaseOrderId?: string | null;
  /** The bin the stock went into or came out of. */
  binCode?: string | null;
  projectRef?: string | null;
  /** Standard costing: paid above (positive) or below the standard, for the whole receipt, in paise. */
  varianceInPaise?: number | null;
  /** Set when the change is waiting for approval: nothing was posted. */
  pendingAdjustmentId?: string | null;
  pendingNumber?: string | null;
}

export interface StockQuantityInput {
  productId: string;
  locationId: string;
  /** Signed for an adjustment; the counted figure for a count. */
  quantity: number;
  reason?: string | null;
  /** For a part tracked by batch or serial. */
  lots?: StockLotLine[] | null;
  /** Receiving: each unit's cost in paise before GST; moves the average cost. */
  unitCostInPaise?: number | null;
  /** The bin the stock goes into (receiving) or comes out of; for a count, the bin counted. */
  binId?: string | null;
  /** The project, machine or line the stock is for. */
  projectRef?: string | null;
  /** The unit the quantity is in, when not the part's own (a conversion on the part). */
  unit?: string | null;
}

export interface StockImportLineDto {
  line: number;
  partNumber: string;
  location?: string | null;
  quantity: number;
  minLevel?: number | null;
  productName?: string | null;
  onHandNow?: number | null;
  error?: string | null;
  lot?: string | null;
  expiresOn?: string | null;
}

export interface StockImportCheckDto {
  usable: number;
  problems: number;
  lines: StockImportLineDto[];
}

/** Stock management, with the re-order portal add-on. */
@Injectable({ providedIn: 'root' })
export class InventoryService {
  private restService = inject(RestService);
  apiName = 'AutoReach';
  private base = '/api/auto-reach/inventory';

  getSettings = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, InventorySettingsDto>(
      { method: 'GET', headers: { Accept: 'application/json' }, url: `${this.base}/settings` },
      { apiName: this.apiName, ...config },
    );

  updateSettings = (
    input: {
      keptIn: StockKeptIn;
      defaultLocationId?: string | null;
      issueOnWin: boolean;
      defaultCostingMethod?: CostingMethod;
      postGoodsReceipts?: boolean;
      /** Always applied: null turns approval off. */
      adjustmentApprovalLimitInPaise?: number | null;
      /** Always applied: null turns purchase approval off. */
      purchaseApprovalLimitInPaise?: number | null;
      /** Omit to keep the current alert window. */
      expiryAlertDays?: number | null;
      /** Always applied: null turns the counting schedule off. */
      countEveryDays?: number | null;
      /** Omit to keep the setting. */
      separateApprovals?: boolean | null;
      /** Omit to keep the ledger settings as they are. */
      ledger?: {
        on: boolean;
        stockAccountId?: string | null;
        goodsReceivedAccountId?: string | null;
        costOfSalesAccountId?: string | null;
        stockAdjustmentAccountId?: string | null;
        priceVarianceAccountId?: string | null;
      };
    },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, InventorySettingsDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: `${this.base}/settings`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getLocations = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockLocationDto[]>(
      { method: 'GET', headers: { Accept: 'application/json' }, url: `${this.base}/locations` },
      { apiName: this.apiName, ...config },
    );

  createLocation = (
    input: { name: string; isActive: boolean; kind?: LocationKind | null },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockLocationDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/location`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  updateLocation = (
    id: string,
    input: { name: string; isActive: boolean; kind?: LocationKind | null },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockLocationDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/location`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getLevels = (filter?: string | null, lowOnly = false, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockItemDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/levels`,
        params: { filter: filter || undefined, lowOnly },
      },
      { apiName: this.apiName, ...config },
    );

  getMovements = (
    productId?: string | null,
    locationId?: string | null,
    projectRef?: string | null,
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockMovementDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/movements`,
        params: {
          productId: productId || undefined,
          locationId: locationId || undefined,
          projectRef: projectRef || undefined,
        },
      },
      { apiName: this.apiName, ...config },
    );

  receive = (input: StockQuantityInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockMovementDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/receive`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  issue = (input: StockQuantityInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockMovementDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/issue`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  /** Moves stock between two locations: a transfer-out and a transfer-in per batch or serial. */
  transfer = (input: StockTransferInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockMovementDto[]>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/transfer`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  /** A correction: signed quantity, and a reason is required. */
  adjust = (input: StockQuantityInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockMovementDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/adjust`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  /** Null when the count matched what was on hand. */
  count = (input: StockQuantityInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockMovementDto | null>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/count`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  setMinLevel = (
    input: { productId: string; locationId: string; minLevel?: number | null },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockItemDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/set-min-level`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  checkImport = (input: { csv: string; setToCount: boolean }, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockImportCheckDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/check-import`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  applyImport = (input: { csv: string; setToCount: boolean }, config?: Partial<Rest.Config>) =>
    this.restService.request<any, number>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/apply-import`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getBins = (locationId?: string | null, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockBinDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/bins`,
        params: { locationId: locationId || undefined },
      },
      { apiName: this.apiName, ...config },
    );

  createBin = (input: SaveStockBinInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockBinDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/bin`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  updateBin = (id: string, input: SaveStockBinInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockBinDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/bin`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  /** The bin a part is normally kept in at a location; null clears it. */
  setBin = (
    input: { productId: string; locationId: string; binId?: string | null },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockItemDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/set-bin`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  setLimits = (
    input: {
      productId: string;
      locationId: string;
      maxLevel?: number | null;
      safetyStock?: number | null;
    },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockItemDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/set-limits`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getAdjustments = (state?: AdjustmentState | null, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockAdjustmentDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/adjustments`,
        params: { state: state || undefined },
      },
      { apiName: this.apiName, ...config },
    );

  approveAdjustment = (id: string, note?: string | null, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockAdjustmentDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/approve-adjustment`,
        body: { note: note || null },
      },
      { apiName: this.apiName, ...config },
    );

  rejectAdjustment = (id: string, note?: string | null, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockAdjustmentDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/reject-adjustment`,
        body: { note: note || null },
      },
      { apiName: this.apiName, ...config },
    );

  cancelAdjustment = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockAdjustmentDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/cancel-adjustment`,
      },
      { apiName: this.apiName, ...config },
    );

  getCycleCounts = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, CycleCountDto[]>(
      { method: 'GET', headers: { Accept: 'application/json' }, url: `${this.base}/cycle-counts` },
      { apiName: this.apiName, ...config },
    );

  createCycleCount = (
    input: {
      locationId: string;
      scope: CycleCountScope;
      name?: string | null;
      productIds?: string[] | null;
    },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, CycleCountDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/cycle-count`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  saveCycleCount = (
    id: string,
    input: { lines: { lineId: string; countedQuantity?: number | null }[] },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, CycleCountDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/save-cycle-count`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  postCycleCount = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, CycleCountDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/post-cycle-count`,
      },
      { apiName: this.apiName, ...config },
    );

  cancelCycleCount = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, CycleCountDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/cancel-cycle-count`,
      },
      { apiName: this.apiName, ...config },
    );

  /** Moves stock between bins at a location; no from-bin puts away stock that has no bin yet. */
  moveBin = (
    input: {
      productId: string;
      locationId: string;
      fromBinId?: string | null;
      toBinId: string;
      quantity: number;
      reason?: string | null;
    },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockMovementDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/move-bin`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getBinStock = (
    locationId?: string | null,
    binId?: string | null,
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockBinContentDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/bin-stock`,
        params: { locationId: locationId || undefined, binId: binId || undefined },
      },
      { apiName: this.apiName, ...config },
    );

  /** Sets stock aside so it cannot be sold, or releases it. */
  quarantine = (
    input: {
      productId: string;
      locationId: string;
      quantity: number;
      release: boolean;
      reason?: string | null;
    },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockMovementDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/quarantine`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getTransferOrders = (openOnly = false, config?: Partial<Rest.Config>) =>
    this.restService.request<any, TransferOrderDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/transfer-orders`,
        params: { openOnly },
      },
      { apiName: this.apiName, ...config },
    );

  createTransferOrder = (input: CreateTransferOrderInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, TransferOrderDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/transfer-order`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  dispatchTransferOrder = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, TransferOrderDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/dispatch-transfer-order`,
      },
      { apiName: this.apiName, ...config },
    );

  receiveTransferOrder = (
    id: string,
    input: { lines?: { lineId: string; receivedQuantity: number }[] | null },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, TransferOrderDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/receive-transfer-order`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  cancelTransferOrder = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, TransferOrderDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/cancel-transfer-order`,
      },
      { apiName: this.apiName, ...config },
    );

  /** A part's own costing method; null follows the workspace's. */
  setCostingMethod = (
    input: { productId: string; method: CostingMethod | null; standardCostInPaise?: number | null },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockItemDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/set-costing-method`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getCostLayers = (productId: string, locationId?: string | null, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockCostLayerDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/cost-layers`,
        params: { productId, locationId: locationId || undefined },
      },
      { apiName: this.apiName, ...config },
    );

  setTracking = (
    input: { productId: string; tracking: StockTracking },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockItemDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/set-tracking`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getLots = (
    productId?: string | null,
    locationId?: string | null,
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockLotDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/lots`,
        params: { productId: productId || undefined, locationId: locationId || undefined },
      },
      { apiName: this.apiName, ...config },
    );

  getCountsDue = (locationId: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, CountDueDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/counts-due`,
        params: { locationId },
      },
      { apiName: this.apiName, ...config },
    );

  getExpiringLots = (days?: number | null, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockLotDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/expiring-lots`,
        params: { days: days ?? undefined },
      },
      { apiName: this.apiName, ...config },
    );

  setLotDates = (
    input: {
      lotId: string;
      manufacturedOn?: string | null;
      warrantyUntil?: string | null;
      expiresOn?: string | null;
    },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, StockLotDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/lot-dates`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getErpStock = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, ErpStockDto[]>(
      { method: 'GET', headers: { Accept: 'application/json' }, url: `${this.base}/erp-stock` },
      { apiName: this.apiName, ...config },
    );

  readErpStock = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, ErpStockReadDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/read-erp-stock`,
      },
      { apiName: this.apiName, ...config },
    );

  getTrace = (number: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, StockMovementDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/trace`,
        params: { number },
      },
      { apiName: this.apiName, ...config },
    );
}
