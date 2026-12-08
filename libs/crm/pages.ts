/** The crm module's public pages, as lazy loaders: the shell routes to them without importing the pages. */
export const crmPages = {
  publicForm: () => import('./forms/public-form').then((m) => m.ArPublicForm),
  reorderPage: () => import('./reorder/reorder-page').then((m) => m.ArReorderPage),
  reorderSignIn: () => import('./reorder/reorder-sign-in').then((m) => m.ArReorderSignIn),
  cataloguePage: () => import('./reorder/catalogue-page').then((m) => m.ArCataloguePage),
};
