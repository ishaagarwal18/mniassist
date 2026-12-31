import { describe, expect, it, vi } from 'vitest';

import { reloadOnNewVersion } from './pwa.service';

function setUp(controlled: boolean, requested = false) {
  let change: () => void = () => undefined;
  const reload = vi.fn();
  reloadOnNewVersion(
    {
      controller: controlled ? ({} as ServiceWorker) : null,
      addEventListener: (_: string, listener: unknown) => (change = listener as () => void),
    },
    () => requested,
    reload,
  );
  return { change: () => change(), reload };
}

describe('reloadOnNewVersion', () => {
  it('does not reload when a first visit is claimed by the worker it just installed', () => {
    const { change, reload } = setUp(false);
    change();
    expect(reload).not.toHaveBeenCalled();
  });

  it('reloads for an update that arrives later in that first visit', () => {
    const { change, reload } = setUp(false);
    change();
    change();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads once when a newer worker takes over', () => {
    const { change, reload } = setUp(true);
    change();
    change();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads when the update was asked for on a page no worker controlled', () => {
    const { change, reload } = setUp(false, true);
    change();
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
