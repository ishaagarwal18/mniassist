import { Routes } from '@angular/router';

/** Routes of the Inventory module (inventory): the stock screens it owns inside the app shell. Purchase orders stay with operations. Map: docs/architecture/modules.md in autoreach-api. */
export const inventoryRoutes: Routes = [
  {
    path: 'stock',
    title: 'Stock · MNI Assist',
    loadComponent: () => import('./stock/stock').then((m) => m.ArStock),
  },
  {
    path: 'stock/transfers',
    title: 'Stock transfers · MNI Assist',
    loadComponent: () => import('./stock/transfers').then((m) => m.ArStockTransfers),
  },
  {
    path: 'stock/adjustments',
    title: 'Stock adjustments · MNI Assist',
    loadComponent: () => import('./stock/adjustments').then((m) => m.ArStockAdjustments),
  },
  {
    path: 'stock/counts',
    title: 'Cycle counts · MNI Assist',
    loadComponent: () => import('./stock/cycle-counts').then((m) => m.ArCycleCounts),
  },
  {
    path: 'stock/planning',
    title: 'Stock planning · MNI Assist',
    loadComponent: () => import('./stock/stock-planning').then((m) => m.ArStockPlanning),
  },
  {
    path: 'stock/expiring',
    title: 'Expiring stock · MNI Assist',
    loadComponent: () => import('./stock/expiring').then((m) => m.ArExpiringLots),
  },
  {
    path: 'stock/quality',
    title: 'Quality � MNI Assist',
    loadComponent: () => import('./stock/quality').then((m) => m.ArQuality),
  },
  {
    path: 'stock/fulfilment',
    title: 'Picking and assembly � MNI Assist',
    loadComponent: () => import('./stock/fulfilment').then((m) => m.ArFulfilment),
  },
  {
    path: 'stock/parts',
    title: 'Part details � MNI Assist',
    loadComponent: () => import('./stock/parts').then((m) => m.ArParts),
  },
];
