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
  private readonly optimistic = signal<SalesPipelineDto[] | null>(null);
  private lastKnown: SalesPipelineDto[] = [];

  private readonly resource = rxResource({
    params: () => ({ tick: this.tick() }),
    stream: () =>
      this.api.getList().pipe(
        map((r) => {
          const items = r.items ?? [];
          this.lastKnown = items;
          this.optimistic.set(null);
          return items;
        }),
      ),
    defaultValue: [],
  });

  readonly pipelines = computed<SalesPipelineDto[]>(() => {
    const opt = this.optimistic();
    if (opt) return opt;
    // Keep the previous pipelines during background reloads so dependent screens never unmount and remount.
    if (this.resource.error() || (this.resource.isLoading() && this.lastKnown.length > 0)) {
      return this.lastKnown;
    }
    return settled(this.resource, this.lastKnown);
  });

  /** Immediately reorders open stages locally and returns the previous snapshot for rollback on failure. */
  reorderStagesOptimistic(pipelineId: string, stageIds: string[]): SalesPipelineDto[] {
    const previous = this.pipelines();
    const order = new Map(stageIds.map((id, idx) => [id, idx]));
    const next = previous.map((pipeline) => {
      if (pipeline.id !== pipelineId || !pipeline.stages) return pipeline;
      const open = pipeline.stages
        .filter((s) => !s.isFixed)
        .slice()
        .sort((a, b) => (order.get(a.id!) ?? 999) - (order.get(b.id!) ?? 999));
      const fixed = pipeline.stages.filter((s) => s.isFixed);
      return { ...pipeline, stages: [...open, ...fixed] };
    });
    this.lastKnown = next;
    this.optimistic.set(next);
    return previous;
  }

  restore(snapshot: SalesPipelineDto[]): void {
    this.lastKnown = snapshot;
    this.optimistic.set(snapshot);
  }

  reload(): void {
    this.tick.update((n) => n + 1);
  }
}
