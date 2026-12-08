import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  Injector,
  ViewContainerRef,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';

import type { Slot } from '@autoreach/core/slots/slot';

/**
 * Renders the panel another module provides for `panel` in `slot` (see `createSlot`). `inputs` are set on the panel and kept in
 * step as they change; `outputs` name handlers for the panel's outputs. Nothing shows if no module provides the panel.
 */
@Component({
  selector: 'ar-slot',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
})
export class ArSlot {
  readonly slot = input.required<Slot>();
  readonly panel = input.required<string>();
  readonly inputs = input<Record<string, unknown>>({});
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly outputs = input<Record<string, (value: any) => void>>({});

  private readonly container = inject(ViewContainerRef);
  private readonly injector = inject(Injector);
  private readonly created = signal<ComponentRef<unknown> | null>(null);

  constructor() {
    effect((onCleanup) => {
      const slot = this.slot();
      const id = this.panel();
      let current = true;
      onCleanup(() => {
        current = false;
        this.container.clear();
        this.created.set(null);
      });
      const entry = (this.injector.get(slot.token, [], { optional: true }) ?? []).find(
        (p) => p.id === id,
      );
      if (!entry) return;
      void entry.load().then((type) => {
        if (!current) return;
        const ref = this.container.createComponent(type);
        for (const name of Object.keys(this.outputs())) {
          const out = (
            ref.instance as Record<string, { subscribe?: (fn: (v: unknown) => void) => unknown }>
          )[name];
          out?.subscribe?.((value) => this.outputs()[name]?.(value));
        }
        this.created.set(ref);
      });
    });

    effect(() => {
      const ref = this.created();
      if (!ref) return;
      for (const [name, value] of Object.entries(this.inputs())) ref.setInput(name, value);
    });
  }
}
