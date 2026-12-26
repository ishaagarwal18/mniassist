import { Routes } from '@angular/router';

/** Routes of the Operations module (operations): the screens it owns inside the app shell. Order is the original order. Map: docs/architecture/modules.md in autoreach-api. */
export const operationsRoutes: Routes = [
  {
    path: 'projects',
    title: 'Projects · MNI Assist',
    loadComponent: () => import('./projects/projects-page').then((m) => m.ArProjectsPage),
  },
  {
    path: 'projects/tender-feed',
    title: 'Tender feed · MNI Assist',
    loadComponent: () => import('./projects/tender-feed-page').then((m) => m.ArTenderFeedPage),
  },
  {
    path: 'projects/report',
    title: 'Project report · MNI Assist',
    loadComponent: () =>
      import('./projects/project-report-page').then((m) => m.ArProjectReportPage),
  },
  {
    path: 'projects/competitors',
    title: 'Competitor brands · MNI Assist',
    loadComponent: () => import('./projects/competitors-page').then((m) => m.ArCompetitorsPage),
  },
  {
    path: 'projects/new',
    title: 'New project · MNI Assist',
    loadComponent: () => import('./projects/project-form-page').then((m) => m.ArProjectFormPage),
  },
  {
    path: 'projects/:id/edit',
    title: 'Edit project · MNI Assist',
    loadComponent: () => import('./projects/project-form-page').then((m) => m.ArProjectFormPage),
  },
  {
    path: 'projects/:id',
    title: 'Project · MNI Assist',
    loadComponent: () => import('./projects/project-page').then((m) => m.ArProjectPage),
  },
  {
    path: 'pipeline/projection-plan',
    title: 'Projection Plan · MNI Assist',
    loadComponent: () =>
      import('./projections/projection-plan/projection-plan').then((m) => m.ArProjectionPlan),
  },
  {
    path: 'purchasing',
    title: 'Purchasing · MNI Assist',
    loadComponent: () => import('./purchasing/purchasing').then((m) => m.ArPurchasing),
  },
  {
    path: 'purchasing/requisitions',
    title: 'Purchase requisitions · MNI Assist',
    loadComponent: () => import('./purchasing/requisitions').then((m) => m.ArRequisitions),
  },
  {
    path: 'purchasing/returns',
    title: 'Returns to suppliers · MNI Assist',
    loadComponent: () => import('./purchasing/vendor-returns').then((m) => m.ArVendorReturns),
  },
  {
    path: 'purchasing/suppliers/new',
    title: 'New supplier · MNI Assist',
    loadComponent: () =>
      import('./purchasing/suppliers/supplier-form-page').then((m) => m.ArSupplierFormPage),
  },
  {
    path: 'purchasing/suppliers/:id/edit',
    title: 'Edit supplier · MNI Assist',
    loadComponent: () =>
      import('./purchasing/suppliers/supplier-form-page').then((m) => m.ArSupplierFormPage),
  },
  {
    path: 'purchasing/orders/new',
    title: 'New purchase order · MNI Assist',
    loadComponent: () =>
      import('./purchasing/orders/new-purchase-order').then((m) => m.ArNewPurchaseOrderPage),
  },
  {
    path: 'purchasing/orders/:id/edit',
    title: 'Edit purchase order · MNI Assist',
    loadComponent: () =>
      import('./purchasing/orders/new-purchase-order').then((m) => m.ArNewPurchaseOrderPage),
  },
  {
    path: 'purchasing/bills/new',
    title: 'Record supplier bill · MNI Assist',
    loadComponent: () =>
      import('./purchasing/bills/new-vendor-bill').then((m) => m.ArNewVendorBillPage),
  },
  {
    path: 'purchasing/debit-notes/new',
    title: 'Issue debit note · MNI Assist',
    loadComponent: () =>
      import('./purchasing/debit-notes/new-debit-note').then((m) => m.ArNewDebitNotePage),
  },
  {
    path: 'purchasing/grn/new',
    title: 'Inward goods receipt · MNI Assist',
    loadComponent: () =>
      import('./purchasing/grn/new-goods-receipt').then((m) => m.ArNewGoodsReceiptPage),
  },
  {
    path: 'purchasing/grn/:id/inspect',
    title: 'QC inspection · MNI Assist',
    loadComponent: () =>
      import('./purchasing/grn/grn-inspect-page').then((m) => m.ArGrnInspectPage),
  },
  {
    path: 'purchasing/grn/:id',
    title: 'Goods receipt · MNI Assist',
    loadComponent: () => import('./purchasing/grn/grn-detail-page').then((m) => m.ArGrnDetailPage),
  },
  {
    path: 'purchasing/grn',
    title: 'Goods receipt (GRN) · MNI Assist',
    loadComponent: () =>
      import('./purchasing/grn/goods-receipt-notes').then((m) => m.GoodsReceiptNotesComponent),
  },
  {
    path: 'purchasing/bills/:id',
    title: 'Vendor bill · MNI Assist',
    loadComponent: () =>
      import('./purchasing/bills/bill-detail-page').then((m) => m.ArBillDetailPage),
  },
  {
    path: 'purchasing/bills',
    title: 'Vendor bills · MNI Assist',
    loadComponent: () =>
      import('./purchasing/bills/vendor-bills').then((m) => m.VendorBillsComponent),
  },
  {
    path: 'purchasing/debit-notes/:id',
    title: 'Debit note · MNI Assist',
    loadComponent: () =>
      import('./purchasing/debit-notes/debit-note-detail-page').then(
        (m) => m.ArDebitNoteDetailPage,
      ),
  },
  {
    path: 'purchasing/debit-notes',
    title: 'Vendor debit notes · MNI Assist',
    loadComponent: () =>
      import('./purchasing/debit-notes/vendor-debit-notes').then(
        (m) => m.VendorDebitNotesComponent,
      ),
  },
  {
    path: 'purchasing/vendor-360',
    title: 'Vendor 360 · MNI Assist',
    loadComponent: () =>
      import('./purchasing/vendor-360/vendor-360').then((m) => m.Vendor360Component),
  },
  {
    path: 'purchasing/vendor-360/:id',
    title: 'Vendor 360 · MNI Assist',
    loadComponent: () =>
      import('./purchasing/vendor-360/vendor-360').then((m) => m.Vendor360Component),
  },
  {
    path: 'manufacturing/bom',
    title: 'Bill of materials · MNI Assist',
    loadComponent: () =>
      import('./manufacturing/bom/bill-of-materials').then((m) => m.BillOfMaterialsComponent),
  },
  {
    path: 'manufacturing/bom/new',
    title: 'Create Bill of Materials · MNI Assist',
    loadComponent: () => import('./manufacturing/bom/new-bom-page').then((m) => m.ArNewBomPage),
  },
  {
    path: 'manufacturing/bom/:id/edit',
    title: 'Edit Bill of Materials · MNI Assist',
    loadComponent: () => import('./manufacturing/bom/new-bom-page').then((m) => m.ArNewBomPage),
  },
  {
    path: 'manufacturing/bom/:id',
    title: 'BOM Details · MNI Assist',
    loadComponent: () =>
      import('./manufacturing/bom/bom-detail-page').then((m) => m.ArBomDetailPage),
  },
  {
    path: 'manufacturing/work-orders/new',
    title: 'New work order · MNI Assist',
    loadComponent: () =>
      import('./manufacturing/work-orders/new-work-order-page').then((m) => m.ArNewWorkOrderPage),
  },
  {
    path: 'manufacturing/work-orders',
    title: 'Work orders · MNI Assist',
    loadComponent: () =>
      import('./manufacturing/work-orders/work-orders').then((m) => m.WorkOrdersComponent),
  },
];
