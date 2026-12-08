import { computed, inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

import { SalesPipelineDto, SalesPipelineService } from '@autoreach/api/pipeline';
import { settled } from '../util/resource';

/** The workspace's sales pipelines with their stages, default first: reference data that other modules pick from. */
@Injectable({ providedIn: 'root' })
export class PipelineDirectory {
  private readonly api = inject(SalesPipelineService);
  private readonly tick = signal(0);

  private readonly resource = rxResource({
    params: () => ({ tick: this.tick() }),
    stream: () => this.api.getList().pipe(map((r) => r.items ?? [])),
    defaultValue: [],
  });

  readonly pipelines = computed<SalesPipelineDto[]>(() => settled(this.resource, []));

  reload(): void {
    this.tick.update((n) => n + 1);
  }
}
