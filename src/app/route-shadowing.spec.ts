import { Route } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { routes } from './app.routes';

/**
 * Angular takes the first route that matches. A route such as `installed-base/:id` therefore swallows `installed-base/sites` when it
 * is listed earlier, and the Sites page is never reached (the machine page opens with the id "sites"). Modules are spread into the
 * shell in order, so this is easy to get wrong when a later module adds a page under an earlier module's parameter route.
 */
function shadowed(list: readonly Route[]): string[] {
  const problems: string[] = [];
  const entries = list.filter(
    (r) => typeof r.path === 'string' && !r.path.includes('**') && !r.canMatch,
  );
  entries.forEach((later, j) => {
    const lateSegments = later.path!.split('/');
    for (let i = 0; i < j; i++) {
      const earlier = entries[i];
      if (earlier.redirectTo !== undefined || earlier.matcher) continue;
      const early = earlier.path!.split('/');
      if (early.length !== lateSegments.length) continue;
      const hides = early.every((seg, k) => seg.startsWith(':') || seg === lateSegments[k]);
      const sameShape = early.every((seg, k) => seg === lateSegments[k]);
      if (hides && !sameShape)
        problems.push(`'${later.path}' is hidden by the earlier '${earlier.path}'`);
    }
  });
  for (const route of list) {
    if (route.children) problems.push(...shadowed(route.children));
  }
  return problems;
}

describe('route order', () => {
  it('no route is hidden by an earlier route with a parameter in the same place', () => {
    expect(shadowed(routes)).toEqual([]);
  });
});
