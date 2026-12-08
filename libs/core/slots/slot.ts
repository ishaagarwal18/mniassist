import { InjectionToken, Provider, Type } from '@angular/core';

/**
 * A slot is a named place where a module shows a panel that a *later* module owns, without importing it. The earlier module
 * creates the slot and renders `<ar-slot>`; the owning module provides the panel with `provideSlotPanel`, and the app shell
 * lists those providers. The panel is loaded on first use, so it stays in the owner's lazy chunk.
 */
export interface SlotPanel {
  /** The id the earlier module asks for, e.g. `'reorder-link'`. */
  readonly id: string;
  readonly load: () => Promise<Type<unknown>>;
}

export interface Slot {
  readonly name: string;
  readonly token: InjectionToken<readonly SlotPanel[]>;
}

export function createSlot(name: string): Slot {
  return { name, token: new InjectionToken<readonly SlotPanel[]>(`ar-slot:${name}`) };
}

export function provideSlotPanel(slot: Slot, panel: SlotPanel): Provider {
  return { provide: slot.token, useValue: panel, multi: true };
}
