import { describe, expect, it } from 'vitest';

import { NAV } from './nav.model';

const items = NAV.flatMap((g) => g.items);
const find = (route: string) => items.find((i) => i.route === route);

describe('menu items follow the channel switches', () => {
  it('WhatsApp-only screens hide when WhatsApp is switched off', () => {
    for (const route of [
      '/channels/numbers',
      '/channels/migrate',
      '/channels/widget',
      '/analytics/ads',
    ]) {
      expect(find(route)?.area, route).toBe('WhatsApp');
    }
  });

  it('WhatsApp calls have a switch of their own and no longer ride on the Voice plan feature', () => {
    expect(find('/calls/whatsapp')?.area).toBe('WhatsAppCalls');
    expect(find('/calls/whatsapp')?.feature).toBeUndefined();
  });

  it('SMS set-up needs the SMS feature', () => {
    expect(find('/channels/sms')?.feature).toBe('Sms');
  });
});
