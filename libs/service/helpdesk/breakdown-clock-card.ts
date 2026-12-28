import { errorMessage } from '@autoreach/core/util/error-message';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

import {
  BreakdownClockDto,
  BreakdownClockService,
} from '@autoreach/api/support/escalation.service';
import { ArCard, ArLoadFailed } from '@autoreach/ui';
import { ACTION_FIELDS, CONDITION_TEXT, duration, hasAction } from './escalation.logic';

/**
 * A breakdown ticket's downtime clock: how long the machine has been down (business time, not counting time waiting for the customer),
 * which policy it follows, and each escalation step: fired, already met, or still to come.
 */
@Component({
  selector: 'ar-breakdown-clock-card',
  imports: [ArLoadFailed, ArCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './breakdown-clock-card.html',
  styleUrl: './breakdown-clock-card.scss',
})
export class ArBreakdownClockCard {
  readonly ticketId = input.required<string>();
  /** Bumped by the page after a change (status, assignment), so the clock is read again. */
  readonly version = input(0);

  private readonly api = inject(BreakdownClockService);
  protected readonly clock = signal<BreakdownClockDto | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly duration = duration;
  protected readonly CONDITION_TEXT = CONDITION_TEXT;

  constructor() {
    effect(() => {
      const id = this.ticketId();
      this.version();

      untracked(() => void this.load(id));
    });
  }

  protected async load(id: string): Promise<void> {
    this.loadError.set(null);
    try {
      this.clock.set(await firstValueFrom(this.api.get(id)));
    } catch (e: unknown) {
      this.clock.set(null);
      this.loadError.set(errorMessage(e, 'The breakdown clock could not be loaded.'));
    }
  }

  protected actionsText(actions: number): string {
    return ACTION_FIELDS.filter((a) => hasAction(actions, a.flag))
      .map((a) => a.label)
      .join(', ');
  }
}
