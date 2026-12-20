import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArIcon } from '@autoreach/ui/icon';
import { PageContextService } from './page-context.service';
import { tipFor } from './screen-tip.logic';
import { ScreenTipStore } from './screen-tip.store';

/**
 * "New to this screen?" — shown once per screen as a one-line bar that opens out on "Show tips": what the
 * screen is for, the first three steps, and a way into the full help. Built from the help topics the help
 * panel already shows, so there is one source of help text.
 */
@Component({
  selector: 'ar-screen-tip',
  imports: [ArIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (tip(); as t) {
      <aside
        class="st"
        [class.st--compact]="expandedId() !== t.id"
        role="complementary"
        aria-label="Tip for this screen"
      >
        <div class="st__head">
          <ar-icon name="help" [size]="16" />
          <strong class="st__title">New to this screen?</strong>
          <!-- The card starts as this one line so it does not cover the screen; "Show tips" opens it. -->
          <button type="button" class="st__expand" (click)="expandedId.set(t.id)">Show tips</button>
          <button type="button" class="st__close" aria-label="Close tip" (click)="dismiss(t.id)">
            <ar-icon name="close" [size]="14" />
          </button>
        </div>
        @if (t.summary) {
          <p class="st__summary">{{ t.summary }}</p>
        }
        @if (t.steps.length) {
          <p class="st__label">How to start</p>
          <ol class="st__steps">
            @for (s of t.steps; track $index) {
              <li>{{ s }}</li>
            }
          </ol>
        }
        <div class="st__actions">
          <button type="button" class="st__link" (click)="turnOff()">Don't show tips</button>
          <span class="st__gap"></span>
          <button type="button" class="st__more" (click)="openHelp($event, t.id)">Full help</button>
          <button type="button" class="st__ok" (click)="dismiss(t.id)">Got it</button>
        </div>
      </aside>
    }
  `,
  styleUrl: './screen-tip.scss',
})
export class ArScreenTip {
  private readonly page = inject(PageContextService);
  private readonly account = inject(CurrentUserService);
  private readonly tips = inject(ScreenTipStore);
  private readonly toasts = inject(ToastService);

  /** Hidden while the help panel is open: the full help is already on screen. */
  protected readonly tip = computed(() =>
    this.page.helpOpen() || !this.account.id()
      ? null
      : tipFor(
          this.page.activeRoutePath(),
          this.page.topic(),
          this.page.summary(),
          this.tips.state(),
        ),
  );

  /** Which tip is opened out; any other tip is the one-line bar (screen-tip.scss). */
  protected readonly expandedId = signal<string | null>(null);

  protected dismiss(id: string): void {
    this.tips.dismiss(id);
  }

  /** Off until turned on again from the help panel (? in the right bar). */
  protected turnOff(): void {
    this.tips.turnOff();
    // The card vanishes, so say where the switch to bring it back is.
    this.toasts.info(
      'Turn them back on any time from Help (?) in the right-hand bar.',
      'Tips are off',
    );
  }

  protected openHelp(event: Event, id: string): void {
    // The right sidebar closes its help panel on any document click; keep this one from reaching it.
    event.stopPropagation();
    this.dismiss(id);
    if (!this.page.helpOpen()) this.page.toggleHelp();
  }
}
