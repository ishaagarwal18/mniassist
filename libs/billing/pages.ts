/** The billing module's public pages, as lazy loaders: the shell routes to them without importing the pages. */
export const billingPages = {
  payPage: () => import('./payments/pay-page').then((m) => m.ArPayPage),
};
