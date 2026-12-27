/** The digital twin module's page outside the app shell, as a lazy loader: the shell routes to it without importing it. */
export const digitaltwinPages = {
  fieldMachine: () => import('./field-machine/field-machine').then((m) => m.ArFieldMachine),
};
