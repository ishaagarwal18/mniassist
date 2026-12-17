import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import type { Slot } from '@autoreach/core/slots/slot';
import { COMMUNICATION_PANELS, COMMUNICATION_SLOT } from '@autoreach/communication/slot';
import { CRM_PANELS, CRM_SLOT } from '@autoreach/crm/slot';
import { OPERATIONS_PANELS, OPERATIONS_SLOT } from '@autoreach/operations/slot';
import { slotProviders } from './slots.providers';

/** Every panel a module asks for in a slot must be provided by exactly one later module, and must load as a component. */
describe('slot providers', () => {
  const cases: [string, Slot, readonly string[]][] = [
    ['communication', COMMUNICATION_SLOT, COMMUNICATION_PANELS],
    ['crm', CRM_SLOT, CRM_PANELS],
    ['operations', OPERATIONS_SLOT, OPERATIONS_PANELS],
  ];

  for (const [name, slot, ids] of cases) {
    describe(`${name} slot`, () => {
      for (const id of ids) {
        it(`provides '${id}' once, as a component`, async () => {
          TestBed.configureTestingModule({ providers: slotProviders });
          const panels = TestBed.inject(slot.token).filter((p) => p.id === id);
          expect(panels).toHaveLength(1);
          expect(typeof (await panels[0].load())).toBe('function');
        }, 90_000);
      }

      it('provides no panel that the module does not declare', () => {
        TestBed.configureTestingModule({ providers: slotProviders });
        const provided = TestBed.inject(slot.token).map((p) => p.id);
        expect(provided.sort()).toEqual([...ids].sort());
      });
    });
  }
});
