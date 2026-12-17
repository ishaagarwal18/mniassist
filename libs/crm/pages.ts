/** The crm module's public pages, as lazy loaders: the shell routes to them without importing the pages. */
export const crmPages = {
  publicForm: () => import('./forms/public-form').then((m) => m.ArPublicForm),
};
