import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PermissionService } from '@abp/ng.core';
import { Router, RouterLink } from '@angular/router';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ArTopbar } from '@autoreach/layout/topbar';
import { AR_DIALOG_INLINE, ArButton } from '@autoreach/ui';
import { ArTicketSettingsDialog } from './ticket-settings-dialog';

@Component({
  selector: 'ar-helpdesk-settings-page',
  imports: [ArTopbar, ArButton, ArTicketSettingsDialog, RouterLink],
  providers: [{ provide: AR_DIALOG_INLINE, useValue: true }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      help="Response times by priority, the public ticket portal, and the WhatsApp templates for sign-off and breakdown updates."
      title="Helpdesk settings"
      subtitle="Response SLAs by priority, automated notifications and customer ticket portal"
    >
      @if (canEscalate()) {
        <a ar-button variant="ghost" routerLink="/helpdesk/escalation">Breakdown escalation</a>
      }
      <button ar-button type="button" variant="ghost" (click)="back()">Back to Helpdesk</button>
    </ar-topbar>
    <div class="page-container ar-scroll">
      <ar-ticket-settings-dialog (closed)="back()" />
    </div>
  `,
  styles: [
    `
      .page-container {
        padding: 1.25rem 1.5rem 2rem;
        max-width: var(--ar-page-form);
      }
    `,
  ],
})
export class ArHelpdeskSettingsPage {
  protected readonly canEscalate = grantedPolicy(
    'AutoReach.FaultCodes.Manage',
    inject(PermissionService),
  );
  private readonly router = inject(Router);

  back(): void {
    void this.router.navigateByUrl('/helpdesk');
  }
}
