import { ChangeDetectionStrategy, Component, ElementRef, inject, input, signal } from '@angular/core';
import { ArIcon } from './icon';

let nextPasswordFieldId = 0;

/**
 * Wraps a projected `<input type="password">` with an accessible Show/Hide
 * password toggle button, preserving the input's own attributes, bindings,
 * validation, and autofill metadata.
 */
@Component({
  selector: 'ar-password-field',
  imports: [ArIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-content />
    <button
      type="button"
      class="ar-pw-toggle"
      [attr.aria-pressed]="show()"
      [attr.aria-label]="show() ? hideLabel() : showLabel()"
      [attr.aria-describedby]="warningId"
      (click)="toggle()"
    >
      <ar-icon [name]="show() ? 'eye-off' : 'eye'" [size]="16" />
    </button>
    <span [id]="warningId" class="ar-sr-only">
      {{ warningText() }}
    </span>
  `,
  styles: `
    :host {
      position: relative;
      display: flex;
      align-items: center;
      width: 100%;
    }
    .ar-pw-toggle {
      position: absolute;
      inset-inline-end: 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 30px;
      height: 30px;
      padding: 0;
      border: 0;
      border-radius: var(--ar-radius-inset);
      background: transparent;
      color: var(--ar-ink-500);
      cursor: pointer;
    }
    .ar-pw-toggle:hover {
      color: var(--ar-ink-900);
    }
    .ar-pw-toggle:focus-visible {
      outline: 2px solid var(--ar-brand-600);
      outline-offset: 1px;
    }
  `,
})
export class ArPasswordField {
  readonly showLabel = input('Show password');
  readonly hideLabel = input('Hide password');
  readonly warningText = input('Warning: this will display your password on the screen.');

  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly warningId = `ar-pw-warn-${++nextPasswordFieldId}`;
  protected readonly show = signal(false);

  protected toggle(): void {
    const next = !this.show();
    this.show.set(next);
    const input = this.host.nativeElement.querySelector('input');
    if (input) {
      input.type = next ? 'text' : 'password';
    }
  }
}
