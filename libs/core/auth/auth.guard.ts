import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { CurrentUserService } from '../services/current-user.service';

/**
 * Route guard for the whole shell.
 *
 * Sign-in is the resource-owner password grant driven by the in-app `/login`
 * screen (the API host issues its own tokens), not an external redirect flow — so
 * the gate is one question: is there a signed-in user? An
 * unauthenticated visitor is sent to `/login` rather than shown the app chrome, and the
 * page they were after is remembered so signing in brings them to it.
 */
export const appAuthGuard: CanActivateFn = (_route, state) => {
  const account = inject(CurrentUserService);
  if (account.isAuthenticated()) {
    return true;
  }
  account.rememberReturnUrl(state.url);
  return inject(Router).createUrlTree(['/login']);
};
