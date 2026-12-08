import { Route } from '@angular/router';
import { AR_DIALOG_INLINE } from '@autoreach/ui/dialog-inline';

/**
 * A screen's form, written as a dialog, shown as its own page: the same component as the list, told which form to show by
 * `data.mode` (e.g. 'new', 'edit', 'import'), with every `ar-dialog` under it rendered in the page (AR_DIALOG_INLINE).
 */
export function formPage(
  path: string,
  title: string,
  mode: string,
  loadComponent: Route['loadComponent'],
): Route {
  return {
    path,
    title: `${title} · MNI Assist`,
    data: { mode },
    providers: [{ provide: AR_DIALOG_INLINE, useValue: true }],
    loadComponent,
  };
}
