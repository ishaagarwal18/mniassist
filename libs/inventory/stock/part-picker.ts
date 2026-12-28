import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ProductService } from '@autoreach/api/library/product.service';

export interface PickedPart {
  productId: string;
  partNumber: string;
  name: string;
}

/** A search box over the part catalogue: type two letters, choose a part. */
@Component({
  selector: 'ar-part-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="ar-field">
      <span class="ar-field__label">{{ label() }}</span>
      <input
        class="ar-field__input"
        placeholder="Search by part number or name"
        [value]="query()"
        (input)="find($any($event.target).value)"
      />
    </label>
    @if (found().length) {
      <ul class="pick">
        @for (p of found(); track p.productId) {
          <li>
            <button type="button" class="act" (click)="choose(p)">
              <b class="ar-mono">{{ p.partNumber }}</b> {{ p.name }}
            </button>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .pick {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .act {
      background: none;
      border: 0;
      padding: var(--ar-space-1) 0;
      cursor: pointer;
      text-align: left;
      font: inherit;
    }
  `,
})
export class ArPartPicker {
  private readonly productsApi = inject(ProductService);
  readonly label = input('Part');
  readonly picked = output<PickedPart>();
  protected readonly query = signal('');
  protected readonly found = signal<PickedPart[]>([]);
  private timer: ReturnType<typeof setTimeout> | null = null;

  protected find(text: string): void {
    this.query.set(text);
    if (this.timer) clearTimeout(this.timer);
    if (text.trim().length < 2) {
      this.found.set([]);
      return;
    }
    this.timer = setTimeout(async () => {
      try {
        const page = await firstValueFrom(
          this.productsApi.getList({ filter: text.trim(), activeOnly: true, maxResultCount: 10 }),
        );
        this.found.set(
          (page.items ?? []).map((p) => ({
            productId: p.id!,
            partNumber: p.partNumber ?? '',
            name: p.name ?? '',
          })),
        );
      } catch {
        this.found.set([]);
      }
    }, 250);
  }

  protected choose(p: PickedPart): void {
    this.picked.emit(p);
    this.query.set('');
    this.found.set([]);
  }
}
