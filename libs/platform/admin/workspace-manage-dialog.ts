import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AccountSwitcher } from '@autoreach/core/auth/account-switch';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import type {
  ChannelProfileDto,
  EmailLimitDto,
  WorkspaceFeatureWarningDto,
} from '@autoreach/api/administration/models';
import { WorkspaceFeatureAdminService } from '@autoreach/api/administration/workspace-feature-admin.service';
import type { WorkspaceFeatureSwitchDto } from '@autoreach/api/administration/models';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { HostWorkspaceService } from '@autoreach/api/administration/host-workspace.service';
import type {
  CustomPlanDto,
  WorkspaceDetailDto,
  WorkspaceFeatureDto,
  WorkspaceUserDto,
} from '@autoreach/api/administration/models';
import { WorkspaceFeatureMode } from '@autoreach/api/administration/workspace-feature-mode.enum';
import { BillingCycle } from '@autoreach/api/billing/billing-cycle.enum';
import { InvoiceState } from '@autoreach/api/billing/invoice-state.enum';
import { PlanFeature } from '@autoreach/api/billing/plan-feature.enum';
import type { InvoiceDto } from '@autoreach/api/billing/models';
import {
  ArBanner,
  ArButton,
  ArChip,
  ArDialog,
  ArTabs,
  ArDateInput,
  ArPasswordField,
  ArSelect,
  ArState,
} from '@autoreach/ui';
import { GridModule } from '@syncfusion/ej2-angular-grids';
import { ArGrid } from '@autoreach/ui/grid';
import {
  InvoiceForm,
  MODE_OPTIONS,
  PLAN_OPTIONS,
  PlanForm,
  assignPlanInput,
  featureLabel,
  generateInvoiceInput,
  invoiceFormDefault,
  invoiceStateChip,
  planFormFrom,
  rupees,
  subscriptionSummary,
} from './workspace-admin.logic';

type Tab = 'Status' | 'Plan' | 'Features' | 'Users' | 'Invoices' | 'Database';
const TABS: readonly Tab[] = ['Status', 'Plan', 'Features', 'Users', 'Invoices', 'Database'];

/**
 * The platform's controls for one workspace: suspend or reactivate it, put it on a plan,
 * override single features, give it its own database, and enter it as its owner. Every
 * action is the host's and is recorded in the host audit log.
 */
@Component({
  selector: 'ar-workspace-manage-dialog',
  imports: [
    ArDialog,
    ArButton,
    ArBanner,
    ArChip,
    ArTabs,
    DatePipe,
    RouterLink,
    ArGrid,
    GridModule,
    ArDateInput,
    ArPasswordField,
    ArSelect,
    ArState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog
      [title]="'Manage · ' + tenantName()"
      width="min(760px, calc(100vw - 32px))"
      (dismiss)="closed.emit(changed())"
    >
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }

      @if (detail(); as d) {
        <div class="wm__head">
          <div class="wm__facts">
            @if (d.isSuspended) {
              <ar-chip tone="bad" [dot]="true">Suspended</ar-chip>
            } @else {
              <ar-chip tone="good" [dot]="true">Active</ar-chip>
            }
            <span>{{ summary() }}</span>
            <span>· {{ d.memberCount }} member{{ d.memberCount === 1 ? '' : 's' }}</span>
            <span>· created {{ d.creationTime | date: 'dd MMM yyyy' }}</span>
          </div>
          <button
            ar-button
            type="button"
            variant="ghost"
            icon="user"
            [disabled]="d.isSuspended || busy()"
            [title]="d.isSuspended ? 'Reactivate the workspace first' : ''"
            (click)="enter(d)"
          >
            Enter workspace
          </button>
        </div>

        <ar-tabs [tabs]="tabs" [(active)]="tab" />

        @switch (tab()) {
          @case ('Status') {
            @if (d.isSuspended) {
              <ar-banner tone="bad">
                Suspended {{ d.suspendedAtUtc | date: 'dd MMM yyyy, HH:mm' }}
                @if (d.suspendedBy) {
                  by {{ d.suspendedBy }}
                }
                — {{ d.suspendedReason || 'no reason given' }}. Nobody in it can sign in or use the
                API.
              </ar-banner>
              <div class="wm__row">
                <button
                  ar-button
                  type="button"
                  variant="primary"
                  [disabled]="busy()"
                  (click)="reactivate(d)"
                >
                  Reactivate workspace
                </button>
              </div>
            } @else {
              <p class="wm__p">
                Suspending stops everyone in this workspace signing in or using the API, at once,
                until you reactivate it. Nothing is deleted. The reason is kept with the workspace.
              </p>
              <div class="wm__row">
                <button
                  ar-button
                  type="button"
                  variant="danger"
                  [disabled]="busy()"
                  (click)="suspend(d)"
                >
                  Suspend workspace
                </button>
              </div>
            }
          }

          @case ('Plan') {
            @if (d.subscription; as s) {
              <p class="wm__p">
                Now: {{ summary() }} · {{ rupees(s.monthlyFeeInPaise) }} a month ·
                {{ s.includedAgentSeats }} seats.
              </p>
            }
            <details class="wm__p">
              <summary>Manage custom plans</summary>
              <label class="fld">
                <span class="fld__k">Plan to edit</span>
                <select
                  class="ar-field__input"
                  [value]="editingCustomPlanId()"
                  (change)="editCustomPlan($any($event.target).value)"
                >
                  <option value="">Create a new plan</option>
                  @for (p of customPlans(); track p.id) {
                    <option [value]="p.id">{{ p.name }}</option>
                  }
                </select>
              </label>
              <p>Choose a base tier for billing and limits, then select the features to include.</p>
              @if (editingCustomPlanId()) {
                <p>Assign the plan again to apply these changes to a workspace already using it.</p>
              }
              <div class="wm__grid">
                <label class="fld">
                  <span class="fld__k">Plan name</span>
                  <input
                    class="ar-field__input"
                    maxlength="80"
                    [value]="customName()"
                    (input)="customName.set($any($event.target).value)"
                  />
                </label>
                <label class="fld">
                  <span class="fld__k">Base tier</span>
                  <select
                    class="ar-field__input"
                    [value]="customBase()"
                    (change)="customBase.set(+$any($event.target).value)"
                  >
                    @for (p of plans; track p.value) {
                      <option [value]="p.value">{{ p.label }}</option>
                    }
                  </select>
                </label>
              </div>
              <fieldset>
                <legend>Included features</legend>
                <div class="wm__grid">
                  @for (feature of planFeatures; track feature) {
                    <label>
                      <input
                        type="checkbox"
                        [checked]="customFeatures().includes(feature)"
                        (change)="toggleCustomFeature(feature, $any($event.target).checked)"
                      />
                      {{ label(feature) }}
                    </label>
                  }
                </div>
              </fieldset>
              <div class="wm__row">
                <button
                  ar-button
                  type="button"
                  variant="primary"
                  [disabled]="busy() || !customName().trim()"
                  (click)="saveCustomPlan()"
                >
                  {{ editingCustomPlanId() ? 'Save plan changes' : 'Save custom plan' }}
                </button>
                @if (editingCustomPlanId()) {
                  <button
                    ar-button
                    type="button"
                    variant="ghost"
                    [disabled]="busy()"
                    (click)="editCustomPlan('')"
                  >
                    Cancel edit
                  </button>
                }
              </div>
            </details>
            <div class="wm__grid">
              <label class="fld">
                <span class="fld__k">Plan</span>
                <select
                  class="ar-field__input"
                  [value]="selectedCustomPlanId() || form().plan"
                  (change)="selectPlan($any($event.target).value)"
                >
                  @for (p of plans; track p.value) {
                    <option [value]="p.value">{{ p.label }}</option>
                  }
                  @for (p of customPlans(); track p.id) {
                    <option [value]="p.id">{{ p.name }}</option>
                  }
                </select>
              </label>
              <label class="fld">
                <span class="fld__k">Billing</span>
                <select
                  class="ar-field__input"
                  [value]="form().cycle"
                  (change)="patch({ cycle: +$any($event.target).value })"
                >
                  <option [value]="Cycle.Monthly">Monthly</option>
                  <option [value]="Cycle.Annual">Annual</option>
                </select>
              </label>
              <label class="fld">
                <span class="fld__k">Current period ends</span>
                <input
                  arNative
                  type="date"
                  class="ar-field__input"
                  [value]="form().periodEnd"
                  (change)="patch({ periodEnd: $any($event.target).value })"
                />
                <span class="fld__h">Blank: one billing cycle from today.</span>
              </label>
              <label class="fld">
                <span class="fld__k">Plan ends</span>
                <input
                  arNative
                  type="date"
                  class="ar-field__input"
                  [value]="form().expires"
                  (change)="patch({ expires: $any($event.target).value })"
                />
                <span class="fld__h">Blank: renews until changed.</span>
              </label>
              <label class="fld">
                <span class="fld__k">Monthly fee (₹, optional)</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  class="ar-field__input"
                  placeholder="The plan's list price"
                  [value]="form().monthlyFeeRupees"
                  (input)="patch({ monthlyFeeRupees: $any($event.target).value })"
                />
              </label>
              <label class="fld">
                <span class="fld__k">Agent seats (optional)</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  class="ar-field__input"
                  placeholder="What the plan includes"
                  [value]="form().seats"
                  (input)="patch({ seats: $any($event.target).value })"
                />
              </label>
            </div>
            <label class="wm__check">
              <input
                type="checkbox"
                [checked]="form().isTrial"
                (change)="patch({ isTrial: $any($event.target).checked })"
              />
              A trial — it ends at the end of the current period unless it is paid for
            </label>
            @if (d.ipAllowListEntries) {
              <h4 class="wm__h">Allowed network addresses</h4>
              <div class="wm__row">
                <p class="wm__p">
                  Sign-in is limited to {{ d.ipAllowListEntries }}
                  {{ d.ipAllowListEntries === 1 ? 'address or range' : 'addresses or ranges' }}. If
                  its people are locked out, turn the limit off; they can set it again under
                  Security policy.
                </p>
                <button
                  ar-button
                  type="button"
                  variant="ghost"
                  [disabled]="busy()"
                  (click)="clearIps(d)"
                >
                  Turn off
                </button>
              </div>
            }
            <h4 class="wm__h">Wallet</h4>
            <p class="wm__p">
              Balance {{ rupees(d.walletBalanceInPaise) }}. Grace lets sending carry on below zero
              up to this amount; at zero minus the grace, campaigns stop until a top-up.
            </p>
            <div class="wm__row">
              <label class="fld">
                <span class="fld__k">Grace allowance (₹)</span>
                <input
                  type="number"
                  min="0"
                  max="100000"
                  step="100"
                  class="ar-field__input"
                  [value]="graceRupees()"
                  (input)="graceRupees.set($any($event.target).value)"
                />
              </label>
              <button
                ar-button
                type="button"
                variant="ghost"
                [disabled]="busy()"
                (click)="setGrace(d)"
              >
                Save grace
              </button>
            </div>
            <div class="wm__row">
              <button
                ar-button
                type="button"
                variant="primary"
                [disabled]="busy()"
                (click)="assignPlan(d)"
              >
                Assign plan
              </button>
              <span class="fld__h">No proration: the new terms start today.</span>
            </div>
          }

          @case ('Features') {
            <p class="wm__p">
              Turn one feature on or off for this workspace whatever its plan says. “As the plan
              says” removes the override.
            </p>
            <ejs-grid
              arGrid="workspace-feature-overrides"
              [dataSource]="d.features"
              aria-label="Feature Overrides"
              [arGridSearch]="false"
              [arGridTools]="false"
            >
              <e-columns>
                <e-column field="feature" headerText="Feature" width="220">
                  <ng-template #template let-f>
                    <span>{{ label(f.feature) }}</span>
                  </ng-template>
                </e-column>
                <e-column headerText="In the plan" width="120">
                  <ng-template #template let-f>
                    <span>{{ f.includedByPlan ? 'Yes' : 'No' }}</span>
                  </ng-template>
                </e-column>
                <e-column headerText="Override" width="180">
                  <ng-template #template let-f>
                    <select
                      arNative
                      class="ar-field__input wm__mode"
                      [attr.aria-label]="'Override for ' + label(f.feature)"
                      [value]="f.mode"
                      [disabled]="busy()"
                      (change)="setFeature(d, f, +$any($event.target).value)"
                    >
                      @for (m of modes; track m.value) {
                        <option [value]="m.value">{{ m.label }}</option>
                      }
                    </select>
                  </ng-template>
                </e-column>
                <e-column headerText="Gets it" width="120">
                  <ng-template #template let-f>
                    <ar-chip [tone]="f.effective ? 'good' : 'neutral'">
                      {{ f.effective ? 'On' : 'Off' }}
                    </ar-chip>
                  </ng-template>
                </e-column>
              </e-columns>
            </ejs-grid>

            <h4 class="wm__h">Channels in one step</h4>
            <p class="wm__p">
              A shortcut that sets the channel switches below; each can still be changed after.
              Email is in every plan and always on.
            </p>
            <div class="wm__profiles">
              @for (p of profiles(); track p.key) {
                <button
                  ar-button
                  variant="ghost"
                  type="button"
                  [disabled]="busy()"
                  [title]="p.description"
                  (click)="applyProfile(d, p)"
                >
                  {{ p.name }}
                </button>
              }
            </div>
            @if (switchNotes().length) {
              <p class="wm__p" role="status">
                Kept, and no longer working in this workspace:
                @for (n of switchNotes(); track n.feature + n.label) {
                  <span class="wm__hint">{{ n.count }} × {{ n.label.toLowerCase() }}; </span>
                }
              </p>
            }

            <h4 class="wm__h">Marketing email per day</h4>
            <p class="wm__p">
              Campaigns send from the workspace's own mailbox. This is the most a day can ever reach
              for this workspace. Empty means what its plan allows ({{
                emailLimit()?.defaultCeiling ?? 20000
              }}), which you set on Platform › Plans.
            </p>
            <div class="wm__profiles">
              <input
                class="ar-field__input"
                type="number"
                min="1"
                max="1000000"
                aria-label="Daily marketing email ceiling"
                [value]="emailCeilingText()"
                (input)="emailCeilingText.set($any($event.target).value)"
              />
              <button
                ar-button
                variant="ghost"
                type="button"
                [disabled]="busy()"
                (click)="saveEmailCeiling(d)"
              >
                Save
              </button>
            </div>

            <h4 class="wm__h">Parts of the product you can switch off</h4>
            <p class="wm__p">
              These parts are on for every plan. Switching one off hides it and stops its work for
              this workspace; nothing is deleted, and switching it back on restores it at once. Each
              switch stands alone: a step that sends on a switched-off channel is skipped.
            </p>
            @if (areaSwitches(); as areas) {
              @for (s of areas; track s.name) {
                <div class="wm__switch">
                  <div class="wm__switch-name">
                    <span>{{ s.displayName }}</span>
                    @if (s.dependsOn.length) {
                      <small class="wm__hint">Runs on {{ s.dependsOn.join(', ') }}</small>
                    }
                  </div>
                  <ar-chip [tone]="s.enabled ? 'good' : 'neutral'">{{
                    s.enabled ? 'On' : 'Off'
                  }}</ar-chip>
                  <button
                    ar-button
                    variant="ghost"
                    type="button"
                    [disabled]="busy()"
                    [attr.aria-label]="(s.enabled ? 'Switch off ' : 'Switch on ') + s.displayName"
                    (click)="toggleSwitch(d, s)"
                  >
                    {{ s.enabled ? 'Switch off' : 'Switch on' }}
                  </button>
                </div>
              }
            } @else {
              <ar-state [loading]="true" what="" />
            }
          }

          @case ('Users') {
            <p class="wm__p">
              Set a new password for anyone in this workspace — for an owner who is locked out, for
              example. Their current password is not needed. They are signed out everywhere, and are
              asked to choose their own at the next sign-in unless you untick that.
            </p>
            @if (users(); as list) {
              <ejs-grid arGrid="workspace-users" [dataSource]="list" aria-label="Workspace Users">
                <e-columns>
                  <e-column field="userName" headerText="User" width="220">
                    <ng-template #template let-u>
                      <div class="wm__user">{{ u.name || u.userName }}</div>
                      <div class="wm__sub">{{ u.email || u.userName }}</div>
                    </ng-template>
                  </e-column>
                  <e-column headerText="Status" width="180">
                    <ng-template #template let-u>
                      <div class="u-chips">
                        @if (!u.isActive) {
                          <ar-chip tone="neutral">Inactive</ar-chip>
                        } @else if (u.isLockedOut) {
                          <ar-chip tone="bad">Locked out</ar-chip>
                        } @else {
                          <ar-chip tone="good">Active</ar-chip>
                        }
                        @if (u.mustChangePasswordOnNextSignIn) {
                          <ar-chip tone="amber">Must change password</ar-chip>
                        }
                      </div>
                    </ng-template>
                  </e-column>
                  <e-column
                    field="lastPasswordChangeTime"
                    headerText="Password last changed"
                    width="180"
                  >
                    <ng-template #template let-u>
                      <span>
                        {{
                          u.lastPasswordChangeTime
                            ? (u.lastPasswordChangeTime | date: 'dd MMM yyyy, HH:mm')
                            : '—'
                        }}
                      </span>
                    </ng-template>
                  </e-column>
                  <e-column headerText="Actions" width="60">
                    <ng-template #template let-u>
                      <button
                        ar-button
                        type="button"
                        variant="ghost"
                        icon="shield"
                        title="Set password"
                        [disabled]="busy()"
                        (click)="openPassword(u)"
                      ></button>
                    </ng-template>
                  </e-column>
                </e-columns>
              </ejs-grid>

              @if (pwFor(); as u) {
                <div class="wm__pw-card">
                  <div class="wm__pw-head">
                    <h4 class="u-h4-md">
                      Set new password for <strong>{{ u.name || u.userName }}</strong>
                    </h4>
                    <button ar-button type="button" variant="ghost" (click)="pwFor.set(null)">
                      Cancel
                    </button>
                  </div>
                  <div class="wm__pw">
                    <label class="fld">
                      <span class="fld__k">New password for {{ u.name || u.userName }}</span>
                      <ar-password-field>
                        <input
                          class="ar-field__input"
                          type="password"
                          autocomplete="new-password"
                          [value]="pwNew()"
                          (input)="pwNew.set($any($event.target).value)"
                        />
                      </ar-password-field>
                    </label>
                    <label class="fld">
                      <span class="fld__k">Type it again</span>
                      <ar-password-field>
                        <input
                          class="ar-field__input"
                          type="password"
                          autocomplete="new-password"
                          [value]="pwAgain()"
                          (input)="pwAgain.set($any($event.target).value)"
                        />
                      </ar-password-field>
                    </label>
                    <label class="wm__check">
                      <input
                        type="checkbox"
                        [checked]="pwMustChange()"
                        (change)="pwMustChange.set($any($event.target).checked)"
                      />
                      Ask them to choose a new one at their next sign-in
                    </label>
                    <div class="wm__row">
                      <button
                        ar-button
                        type="button"
                        variant="primary"
                        [disabled]="busy()"
                        (click)="setPassword(d, u)"
                      >
                        {{ busy() ? 'Saving…' : 'Set password' }}
                      </button>
                      <button ar-button type="button" variant="ghost" (click)="pwFor.set(null)">
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              }
            } @else {
              <ar-state [loading]="true" what="users" />
            }
          }

          @case ('Invoices') {
            <p class="wm__p">
              The platform’s subscription invoices to {{ d.name }}: from your Business profile, to
              theirs. A new invoice starts as a draft you can check and download. Issuing it makes
              it final and sends it to the workspace: they are told in the app and by email, and
              find it on their Billing → Invoices.
            </p>
            <div class="wm__grid">
              <label class="fld">
                <span class="fld__k">From</span>
                <input
                  type="date"
                  class="ar-field__input"
                  [value]="invForm().start"
                  (change)="patchInvoice({ start: $any($event.target).value })"
                />
              </label>
              <label class="fld">
                <span class="fld__k">To</span>
                <input
                  type="date"
                  class="ar-field__input"
                  [value]="invForm().end"
                  (change)="patchInvoice({ end: $any($event.target).value })"
                />
              </label>
              <label class="fld">
                <span class="fld__k">Place of supply (optional)</span>
                <input
                  class="ar-field__input ar-mono"
                  inputmode="numeric"
                  maxlength="2"
                  placeholder="e.g. 27"
                  [value]="invForm().place"
                  (input)="patchInvoice({ place: $any($event.target).value })"
                />
                <span class="fld__h">Blank: from the workspace’s GSTIN or state.</span>
              </label>
            </div>
            <div class="wm__row">
              <button
                ar-button
                type="button"
                variant="primary"
                [disabled]="busy()"
                (click)="generateInvoice(d)"
              >
                Generate draft invoice
              </button>
              <a
                class="wm__link"
                routerLink="/settings/business-profile"
                (click)="closed.emit(changed())"
                >Your business profile</a
              >
            </div>

            @if (invoices(); as list) {
              <ejs-grid
                arGrid="workspace-manage-invoices"
                [dataSource]="list"
                aria-label="Workspace invoices"
              >
                <e-columns>
                  <e-column headerText="Invoice" width="180">
                    <ng-template #template let-i>
                      <div>
                        <div class="wm__user ar-mono font-semibold">{{ i.number || 'Draft' }}</div>
                        @if (i.dueAtUtc && i.state === State.Issued) {
                          <div class="wm__sub text-xs text-muted">
                            Due {{ i.dueAtUtc | date: 'dd MMM yyyy' }}
                          </div>
                        } @else if (i.paidAtUtc) {
                          <div class="wm__sub text-xs text-muted">
                            Paid {{ i.paidAtUtc | date: 'dd MMM yyyy' }}
                          </div>
                        }
                      </div>
                    </ng-template>
                  </e-column>
                  <e-column headerText="Period" width="180">
                    <ng-template #template let-i>
                      {{ i.periodStartUtc | date: 'dd MMM' : '+0530' }} –
                      {{ i.periodEndUtc | date: 'dd MMM yyyy' : '+0530' }}
                    </ng-template>
                  </e-column>
                  <e-column headerText="Total" width="120" [textAlign]="'Right'">
                    <ng-template #template let-i>
                      <span class="font-bold">{{ rupees(i.totalInPaise ?? 0) }}</span>
                    </ng-template>
                  </e-column>
                  <e-column headerText="State" width="120">
                    <ng-template #template let-i>
                      <ar-chip [tone]="chip(i.state).tone">{{ chip(i.state).label }}</ar-chip>
                    </ng-template>
                  </e-column>
                  <e-column headerText="Actions" width="80">
                    <ng-template #template let-i>
                      <div class="wm__act">
                        @if (i.state === State.Draft) {
                          <button
                            ar-button
                            type="button"
                            variant="primary"
                            icon="document"
                            title="Issue invoice"
                            [disabled]="busy()"
                            (click)="issueInvoice(d, i)"
                          ></button>
                        } @else if (i.state === State.Issued) {
                          <button
                            ar-button
                            type="button"
                            variant="ghost"
                            icon="check"
                            title="Mark as paid"
                            [disabled]="busy()"
                            (click)="markInvoicePaid(d, i)"
                          ></button>
                        }
                        <button
                          ar-button
                          type="button"
                          variant="ghost"
                          icon="download"
                          [disabled]="busy()"
                          [attr.aria-label]="
                            'Download ' + (i.number || 'draft invoice') + ' as PDF'
                          "
                          title="Download PDF"
                          (click)="downloadInvoice(d, i)"
                        ></button>
                      </div>
                    </ng-template>
                  </e-column>
                </e-columns>
              </ejs-grid>
            } @else {
              <ar-state [loading]="true" what="invoices" />
            }
          }

          @case ('Database') {
            <section class="wm__db" aria-labelledby="wm-db-title">
              <div class="wm__db-heading">
                <div>
                  <h3 id="wm-db-title" class="wm__db-title">Dedicated database</h3>
                  <p class="wm__p wm__db-intro">
                    Create an isolated SQL Server database for this workspace. Its existing data is
                    copied during setup; the shared database keeps its original rows.
                  </p>
                </div>
                @if (d.hasOwnDatabase || createdDatabaseLocation()) {
                  <ar-chip
                    [dot]="true"
                    [tone]="
                      databaseStep() === 'ready'
                        ? 'good'
                        : databaseStep() === 'failed'
                          ? 'bad'
                          : databaseStep() === 'pending'
                            ? 'amber'
                            : 'teal'
                    "
                  >
                    {{
                      databaseStep() === 'ready'
                        ? 'Ready'
                        : databaseStep() === 'pending'
                          ? 'Migrations pending'
                          : databaseStep() === 'failed'
                            ? 'Needs attention'
                            : 'Dedicated'
                    }}
                  </ar-chip>
                } @else {
                  <ar-chip [dot]="true">Shared database</ar-chip>
                }
              </div>

              <ol class="wm__db-steps" aria-label="Database setup steps">
                <li
                  [class.is-current]="databaseStep() === 'checking'"
                  [class.is-done]="
                    databaseStep() === 'available' ||
                    databaseStep() === 'creating' ||
                    databaseStep() === 'migrating' ||
                    databaseStep() === 'ready'
                  "
                >
                  <span class="wm__db-stepno">1</span>
                  <span
                    ><strong>Choose a name</strong
                    ><small>Use letters, numbers and underscores.</small></span
                  >
                </li>
                <li
                  [class.is-current]="databaseStep() === 'checking'"
                  [class.is-done]="
                    databaseStep() === 'available' ||
                    databaseStep() === 'creating' ||
                    databaseStep() === 'migrating' ||
                    databaseStep() === 'ready'
                  "
                >
                  <span class="wm__db-stepno">2</span>
                  <span
                    ><strong>Check availability</strong
                    ><small>The platform checks the configured SQL Server.</small></span
                  >
                </li>
                <li
                  [class.is-current]="databaseStep() === 'creating'"
                  [class.is-done]="
                    databaseStep() === 'migrating' ||
                    databaseStep() === 'pending' ||
                    databaseStep() === 'ready'
                  "
                >
                  <span class="wm__db-stepno">3</span>
                  <span
                    ><strong>Create database</strong
                    ><small>Creates it on the platform SQL Server.</small></span
                  >
                </li>
                <li
                  [class.is-current]="
                    databaseStep() === 'migrating' || databaseStep() === 'pending'
                  "
                  [class.is-done]="databaseStep() === 'ready'"
                >
                  <span class="wm__db-stepno">4</span>
                  <span
                    ><strong>Apply migrations</strong
                    ><small>Creates the workspace tables and required seed data.</small></span
                  >
                </li>
              </ol>

              @if (d.hasOwnDatabase || createdDatabaseLocation()) {
                <div class="wm__db-location">
                  <span class="wm__db-label">Database</span>
                  <span class="ar-mono">{{ createdDatabaseLocation() || d.databaseLocation }}</span>
                </div>
                <p class="wm__db-status" role="status" aria-live="polite">
                  @switch (databaseStep()) {
                    @case ('creating') {
                      Creating the database…
                    }
                    @case ('migrating') {
                      Applying migrations and initializing the workspace…
                    }
                    @case ('pending') {
                      Database created. Apply migrations to finish setup.
                    }
                    @case ('ready') {
                      Database created and migrations applied successfully.
                    }
                    @case ('failed') {
                      Setup needs attention. Review the error above, then retry migrations.
                    }
                    @default {
                      Dedicated database configured. Run this action to apply any pending
                      migrations.
                    }
                  }
                </p>
                <div class="wm__row">
                  <button
                    ar-button
                    type="button"
                    variant="primary"
                    [disabled]="busy()"
                    (click)="migrate(d)"
                  >
                    {{ busy() ? 'Working…' : 'Apply or update migrations' }}
                  </button>
                  <button
                    ar-button
                    type="button"
                    variant="danger"
                    [disabled]="busy()"
                    (click)="removeDatabase(d)"
                  >
                    Back to the shared database
                  </button>
                </div>
                @if (d.databaseConnectionStringPreview || createdConnectionStringPreview()) {
                  <div class="wm__db-connection">
                    <span class="wm__db-label">Saved connection string</span>
                    <code>{{
                      createdConnectionStringPreview() || d.databaseConnectionStringPreview
                    }}</code>
                    <span class="fld__h"
                      >Saved for tenant connections. Username and password are masked.</span
                    >
                  </div>
                }
              } @else {
                <label class="fld wm__db-name">
                  <span class="fld__k">Database name</span>
                  <input
                    class="ar-field__input"
                    type="text"
                    autocomplete="off"
                    spellcheck="false"
                    maxlength="63"
                    placeholder="e.g. Workspace_Acme"
                    [value]="databaseName()"
                    [disabled]="busy()"
                    (input)="databaseNameChanged($any($event.target).value)"
                    aria-describedby="wm-db-name-help"
                  />
                  <span id="wm-db-name-help" class="fld__h">
                    Starts with a letter; then use letters, numbers or underscores. The name must be
                    unused on this SQL Server.
                  </span>
                </label>

                @if (databaseNameAvailability(); as check) {
                  <p
                    class="wm__db-check"
                    [class.is-good]="check.isAvailable"
                    [class.is-bad]="!check.isAvailable"
                    role="status"
                    aria-live="polite"
                  >
                    {{ check.message }}
                  </p>
                }

                @if (
                  databaseStep() === 'creating' ||
                  databaseStep() === 'migrating' ||
                  databaseStep() === 'pending' ||
                  databaseStep() === 'ready' ||
                  databaseStep() === 'failed'
                ) {
                  <p class="wm__db-status" role="status" aria-live="polite">
                    @switch (databaseStep()) {
                      @case ('creating') {
                        Creating the database…
                      }
                      @case ('migrating') {
                        Database created. Applying migrations…
                      }
                      @case ('pending') {
                        Database created. Migrations are pending.
                      }
                      @case ('ready') {
                        Database setup complete.
                      }
                      @case ('failed') {
                        Setup stopped. Review the error and retry.
                      }
                    }
                  </p>
                }

                <div class="wm__row">
                  <button
                    ar-button
                    type="button"
                    variant="quiet"
                    [disabled]="busy() || !databaseName().trim()"
                    (click)="checkDatabaseName(d)"
                  >
                    {{ databaseStep() === 'checking' ? 'Checking…' : 'Check availability' }}
                  </button>
                  <button
                    ar-button
                    type="button"
                    variant="primary"
                    [disabled]="busy() || !databaseNameAvailability()?.isAvailable"
                    (click)="createDatabase(d)"
                  >
                    {{ busy() ? 'Setting up…' : 'Create database and apply migrations' }}
                  </button>
                </div>
              }
            </section>
          }
        }
      } @else if (!error()) {
        <ar-state [loading]="true" />
      }

      <div dialogActions>
        <button ar-button type="button" variant="ghost" (click)="closed.emit(changed())">
          Close
        </button>
      </div>
    </ar-dialog>
  `,
  styles: `
    @use 'breakpoints' as bp;
    /* As a page (not a popup): use the whole width. */
    :host ::ng-deep .dlg-page {
      width: 100%;
      max-width: none;
      min-width: 0;
      box-sizing: border-box;
      padding: clamp(14px, 2vw, 28px);
    }
    :host ::ng-deep .dlg-page .dlg__body {
      min-width: 0;
    }
    .wm__head {
      padding: var(--ar-space-3) var(--ar-space-4);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-inset);
      background: var(--ar-surface-100);
    }
    .wm__head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--ar-space-2h);
      margin-bottom: var(--ar-space-3);
    }
    .wm__facts {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ar-space-1h);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-600);
    }
    .wm__p {
      margin: var(--ar-space-3) 0;
      font: 400 var(--ar-fs-sm)/1.5 var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .wm__row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ar-space-2h);
      margin-top: var(--ar-space-3);
    }
    .wm__grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
      gap: var(--ar-space-3);
      margin-top: var(--ar-space-3);
    }
    .wm__h {
      margin: var(--ar-space-4h) 0 0;
      font: 600 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .wm__check {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      margin-top: var(--ar-space-3);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .wm__user {
      font-weight: 500;
      color: var(--ar-ink-900);
    }
    .wm__sub {
      font-size: var(--ar-fs-xs);
      color: var(--ar-ink-500);
    }
    .wm__act {
      text-align: right;
      white-space: nowrap;
    }
    .wm__pw-card {
      margin-top: var(--ar-space-4);
      padding: var(--ar-space-4);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-inset);
      background: var(--ar-surface-100);
      display: grid;
      gap: var(--ar-space-3);
    }
    .wm__pw-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .wm__pw {
      display: grid;
      gap: var(--ar-space-2h);
      padding: var(--ar-space-1h) 0;
      max-width: 420px;
    }
    .wm__check {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      font-size: var(--ar-fs-sm);
      color: var(--ar-ink-700);
    }
    .wm__table {
      overflow-x: auto;
      max-height: 52vh;
    }
    .wm__table table {
      width: 100%;
      border-collapse: collapse;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .wm__table th,
    .wm__table td {
      text-align: left;
      padding: var(--ar-space-1h) var(--ar-space-2);
      border-top: 1px solid var(--ar-ink-100);
      vertical-align: middle;
    }
    .wm__table th {
      border-top: 0;
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .wm__profiles {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-2);
      margin-bottom: var(--ar-space-2);
    }
    .wm__switch {
      display: flex;
      align-items: center;
      gap: var(--ar-space-3);
      padding: var(--ar-space-2) 0;
      border-bottom: 1px solid var(--ar-line-200);
    }
    .wm__switch-name {
      display: grid;
      flex: 1;
      min-width: 0;
    }
    .wm__hint {
      color: var(--ar-ink-500);
    }
    .wm__mode {
      min-width: 150px;
    }
    .wm__inv {
      margin-top: var(--ar-space-4);
    }
    .wm__link {
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-blue-600, var(--ar-ink-700));
    }
    .wm__conn {
      min-height: 72px;
      font-family: var(--ar-font-mono);
      width: 100%;
    }
    .wm__db {
      display: grid;
      gap: var(--ar-space-4);
      margin-top: var(--ar-space-2);
      padding: var(--ar-space-4h);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      background: var(--ar-surface-100);
    }
    .wm__db-heading {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--ar-space-4);
    }
    .wm__db-title {
      margin: 0;
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .wm__db-intro {
      max-width: 560px;
      margin: var(--ar-space-1h) 0 0;
    }
    .wm__db-steps {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: var(--ar-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .wm__db-steps li {
      display: flex;
      align-items: flex-start;
      gap: var(--ar-space-2);
      min-width: 0;
      padding: var(--ar-space-2h) var(--ar-space-2);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-inset);
      background: var(--ar-white);
      color: var(--ar-ink-500);
    }
    .wm__db-steps li.is-current {
      border-color: var(--ar-blue-400, var(--ar-line-300));
      color: var(--ar-ink-900);
    }
    .wm__db-steps li.is-done .wm__db-stepno {
      background: var(--ar-green-100, var(--ar-surface-100));
      color: var(--ar-green-600);
    }
    .wm__db-stepno {
      display: grid;
      flex: 0 0 22px;
      width: 22px;
      height: 22px;
      place-items: center;
      border-radius: 50%;
      background: var(--ar-surface-100);
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
    }
    .wm__db-steps strong,
    .wm__db-steps small {
      display: block;
    }
    .wm__db-steps strong {
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-800);
    }
    .wm__db-steps small {
      margin-top: var(--ar-space-1);
      font: 400 var(--ar-fs-xs)/1.35 var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .wm__db-name {
      max-width: 520px;
    }
    .wm__db-name input {
      width: 100%;
    }
    .wm__db-check,
    .wm__db-status {
      margin: 0;
      font: 500 var(--ar-fs-sm)/1.5 var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .wm__db-check.is-good {
      color: var(--ar-green-600);
    }
    .wm__db-check.is-bad {
      color: var(--ar-red-700, var(--ar-ink-700));
    }
    .wm__db-location {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-2);
      align-items: center;
      padding-top: var(--ar-space-1);
    }
    .wm__db-label {
      font: 500 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .wm__db-connection {
      display: grid;
      gap: var(--ar-space-1h);
      margin-top: var(--ar-space-0h);
      padding: var(--ar-space-3);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-inset);
      background: var(--ar-white);
    }
    .wm__db-connection code {
      display: block;
      overflow-wrap: anywhere;
      font: 400 var(--ar-fs-xs)/1.5 var(--ar-font-mono);
      color: var(--ar-ink-700);
    }
    .fld {
      display: block;
      min-width: 0;
    }
    .fld__k {
      display: block;
      margin-bottom: var(--ar-space-1);
      font: 500 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .fld__h {
      display: block;
      margin-top: var(--ar-space-1);
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    @include bp.small {
      :host ::ng-deep .dlg-page .dlg__foot button,
      .wm__head button {
        width: 100%;
        min-height: 44px;
        justify-content: center;
      }
    }
    @media (max-width: 680px) {
      .wm__db {
        padding: var(--ar-space-3h);
      }
      .wm__db-steps {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 420px) {
      .wm__db-steps {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class ArWorkspaceManageDialog {
  private readonly api = inject(HostWorkspaceService);
  private readonly switchApi = inject(WorkspaceFeatureAdminService);
  private readonly dialogs = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly switcher = inject(AccountSwitcher);

  readonly tenantId = input.required<string>();
  readonly tenantName = input.required<string>();
  /** True when something about the workspace changed, so the list can reload. */
  readonly closed = output<boolean>();

  protected readonly tabs = TABS;
  protected readonly plans = PLAN_OPTIONS;
  protected readonly planFeatures = Object.values(PlanFeature).filter(
    (feature): feature is PlanFeature => typeof feature === 'number',
  );
  protected readonly customPlans = signal<CustomPlanDto[]>([]);
  protected readonly editingCustomPlanId = signal('');
  protected readonly selectedCustomPlanId = signal('');
  protected readonly customName = signal('');
  protected readonly customBase = signal(PLAN_OPTIONS[0].value);
  protected readonly customFeatures = signal<PlanFeature[]>([]);
  protected readonly modes = MODE_OPTIONS;
  protected readonly Cycle = BillingCycle;
  protected readonly label = featureLabel;
  protected readonly rupees = rupees;

  protected readonly tab = signal<Tab>('Status');
  protected readonly detail = signal<WorkspaceDetailDto | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly changed = signal(false);
  protected readonly form = signal<PlanForm>(planFormFrom(null));
  protected readonly connection = signal('');
  protected readonly databaseName = signal('');
  protected readonly databaseNameAvailability = signal<{
    isAvailable: boolean;
    message: string;
  } | null>(null);
  protected readonly databaseStep = signal<
    | 'idle'
    | 'checking'
    | 'available'
    | 'occupied'
    | 'creating'
    | 'migrating'
    | 'pending'
    | 'ready'
    | 'failed'
  >('idle');
  protected readonly createdDatabaseLocation = signal<string | null>(null);
  protected readonly createdConnectionStringPreview = signal<string | null>(null);
  protected readonly graceRupees = signal('0');

  protected readonly summary = computed(() => subscriptionSummary(this.detail()?.subscription));

  protected databaseNameChanged(value: string): void {
    this.databaseName.set(value);
    this.databaseNameAvailability.set(null);
    if (!['creating', 'migrating'].includes(this.databaseStep())) this.databaseStep.set('idle');
  }

  // ---- Users: set a password without the current one -------------------------------
  protected readonly users = signal<WorkspaceUserDto[] | null>(null);
  protected readonly pwFor = signal<WorkspaceUserDto | null>(null);
  protected readonly pwNew = signal('');
  protected readonly pwAgain = signal('');
  protected readonly pwMustChange = signal(true);

  // ---- Features: the areas the host can switch off ---------------------------------
  private readonly allSwitches = signal<WorkspaceFeatureSwitchDto[] | null>(null);
  protected readonly profiles = signal<ChannelProfileDto[]>([]);
  protected readonly emailLimit = signal<EmailLimitDto | null>(null);
  protected readonly emailCeilingText = signal('');
  /** What the workspace still holds in the switches just turned off (information only). */
  protected readonly switchNotes = signal<WorkspaceFeatureWarningDto[]>([]);
  protected readonly areaSwitches = computed(
    () => this.allSwitches()?.filter((s) => !s.isPlanFeature) ?? null,
  );

  constructor() {
    // The switches load the first time the Features tab is opened for this workspace.
    effect(() => {
      const id = this.tenantId();
      if (this.tab() !== 'Features' || this.allSwitches() !== null) return;
      untracked(() => void this.loadSwitches(id));
    });
    effect(() => {
      const id = this.tenantId();
      untracked(() => void this.load(id));
    });
    // The users list loads the first time its tab is opened.
    effect(() => {
      if (this.tab() !== 'Users' || this.users() !== null) return;
      untracked(() => void this.loadUsers());
    });
    // So do the invoices.
    effect(() => {
      if (this.tab() !== 'Invoices' || this.invoices() !== null) return;
      untracked(() => void this.loadInvoices());
    });
  }

  // ---- Invoices: the platform billing this workspace ---------------------------------
  protected readonly State = InvoiceState;
  protected readonly chip = invoiceStateChip;
  protected readonly invoices = signal<InvoiceDto[] | null>(null);
  protected readonly invForm = signal<InvoiceForm>(invoiceFormDefault());

  protected patchInvoice(p: Partial<InvoiceForm>): void {
    this.invForm.update((f) => ({ ...f, ...p }));
  }

  private async loadInvoices(): Promise<void> {
    try {
      this.invoices.set(await firstValueFrom(this.api.getInvoices(this.tenantId())));
    } catch (e) {
      this.invoices.set([]);
      this.error.set(readApiError(e));
    }
  }

  /** Runs one invoice change and puts the result in the list in place (or first, if new). */
  private async invoiceAction(work: () => Promise<InvoiceDto>, done: string): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const inv = await work();
      const list = this.invoices() ?? [];
      this.invoices.set(
        list.some((x) => x.id === inv.id)
          ? list.map((x) => (x.id === inv.id ? inv : x))
          : [inv, ...list],
      );
      this.toasts.success(done);
    } catch (e) {
      this.error.set(readApiError(e));
    } finally {
      this.busy.set(false);
    }
  }

  protected async generateInvoice(d: WorkspaceDetailDto): Promise<void> {
    const input = generateInvoiceInput(this.invForm());
    if (typeof input === 'string') {
      this.error.set(input);
      return;
    }
    await this.invoiceAction(
      () => firstValueFrom(this.api.generateInvoice(d.id, input)),
      `Draft invoice for ${d.name} created. Check it, then issue it to share it with them.`,
    );
  }

  protected async issueInvoice(d: WorkspaceDetailDto, i: InvoiceDto): Promise<void> {
    if (
      !(await this.dialogs.confirm({
        title: `Issue this invoice to ${d.name}?`,
        message: `${i.number}, ${rupees(i.totalInPaise ?? 0)}. Once issued it is final and payment falls due; ${d.name} is told in the app and by email, and finds it on Billing → Invoices.`,
        confirmText: 'Issue invoice',
      }))
    )
      return;
    await this.invoiceAction(
      () => firstValueFrom(this.api.issueInvoice(d.id, { invoiceId: i.id! })),
      `Invoice issued to ${d.name}.`,
    );
  }

  protected async markInvoicePaid(d: WorkspaceDetailDto, i: InvoiceDto): Promise<void> {
    if (
      !(await this.dialogs.confirm({
        title: `Mark ${i.number} as paid?`,
        message: `Record that ${d.name} has paid ${rupees(i.totalInPaise ?? 0)}.`,
        confirmText: 'Mark paid',
      }))
    )
      return;
    await this.invoiceAction(
      () => firstValueFrom(this.api.markInvoicePaid(d.id, { invoiceId: i.id! })),
      `${i.number} is marked paid.`,
    );
  }

  protected async downloadInvoice(d: WorkspaceDetailDto, i: InvoiceDto): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const blob = await firstValueFrom(this.api.downloadInvoicePdf(d.id, i.id!));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(i.number || 'draft-invoice').replace(/\//g, '-')}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      this.error.set(readApiError(e, 'The invoice PDF could not be downloaded.'));
    } finally {
      this.busy.set(false);
    }
  }

  private async loadUsers(): Promise<void> {
    try {
      this.users.set(await firstValueFrom(this.api.getUsers(this.tenantId())));
    } catch (e) {
      this.users.set([]);
      this.error.set(readApiError(e));
    }
  }

  protected openPassword(u: WorkspaceUserDto): void {
    this.pwNew.set('');
    this.pwAgain.set('');
    this.pwMustChange.set(true);
    this.pwFor.set(u);
  }

  protected async setPassword(d: WorkspaceDetailDto, u: WorkspaceUserDto): Promise<void> {
    const password = this.pwNew();
    if (!password) {
      this.error.set('Enter the new password.');
      return;
    }
    if (password !== this.pwAgain()) {
      this.error.set('The two passwords do not match.');
      return;
    }
    const who = u.name || u.userName;
    const ok = await this.dialogs.confirm({
      title: `Set a new password for ${who}?`,
      message: `${who} in ${d.name} is signed out everywhere and must use the new password.`,
      confirmText: 'Set password',
    });
    if (!ok) return;

    this.busy.set(true);
    this.error.set(null);
    try {
      const updated = await firstValueFrom(
        this.api.setUserPassword(d.id, {
          userId: u.id,
          newPassword: password,
          mustChangeOnNextSignIn: this.pwMustChange(),
        }),
      );
      this.users.update((list) => (list ?? []).map((x) => (x.id === updated.id ? updated : x)));
      this.pwFor.set(null);
      this.pwNew.set('');
      this.pwAgain.set('');
      this.toasts.success(`${who}'s password was changed. Give it to them by a safe route.`);
    } catch (e) {
      this.error.set(readApiError(e));
    } finally {
      this.busy.set(false);
    }
  }

  private async load(id: string): Promise<void> {
    try {
      this.show(await firstValueFrom(this.api.get(id)));
      this.customPlans.set(await firstValueFrom(this.api.getCustomPlans()));
    } catch (e) {
      this.error.set(readApiError(e));
    }
  }

  private show(d: WorkspaceDetailDto): void {
    this.detail.set(d);
    this.databaseStep.set(
      d.databaseSetupStatus === 'Ready'
        ? 'ready'
        : d.databaseSetupStatus === 'Pending'
          ? 'pending'
          : 'idle',
    );
    this.form.set(planFormFrom(d.subscription));
    this.selectedCustomPlanId.set(d.subscription?.customPlanId ?? '');
    this.graceRupees.set(String((d.walletGraceOverdraftInPaise ?? 0) / 100));
  }

  protected patch(p: Partial<PlanForm>): void {
    this.form.update((f) => ({ ...f, ...p }));
  }

  protected selectPlan(value: string): void {
    const custom = this.customPlans().find((plan) => plan.id === value);
    this.selectedCustomPlanId.set(custom?.id ?? '');
    this.patch({ plan: custom?.basePlan ?? Number(value), monthlyFeeRupees: '', seats: '' });
  }

  protected toggleCustomFeature(feature: PlanFeature, included: boolean): void {
    this.customFeatures.update((features) =>
      included ? [...features, feature] : features.filter((item) => item !== feature),
    );
  }

  protected editCustomPlan(id: string): void {
    const plan = this.customPlans().find((item) => item.id === id);
    this.editingCustomPlanId.set(plan?.id ?? '');
    this.customName.set(plan?.name ?? '');
    this.customBase.set(plan?.basePlan ?? PLAN_OPTIONS[0].value);
    this.customFeatures.set(plan?.features ?? []);
  }

  protected async saveCustomPlan(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const plan = await firstValueFrom(
        this.api.saveCustomPlan({
          id: this.editingCustomPlanId() || undefined,
          name: this.customName().trim(),
          basePlan: this.customBase(),
          features: this.customFeatures(),
        }),
      );
      this.customPlans.update((plans) =>
        plans.some((item) => item.id === plan.id)
          ? plans.map((item) => (item.id === plan.id ? plan : item))
          : [...plans, plan],
      );
      this.selectPlan(plan.id);
      this.editCustomPlan('');
      this.toasts.success(`${plan.name} is ready to assign.`);
    } catch (e) {
      this.error.set(readApiError(e));
    } finally {
      this.busy.set(false);
    }
  }

  /** Runs one change, shows the new state, and remembers the list needs a reload. */
  private async run(work: () => Promise<WorkspaceDetailDto>, done: string): Promise<boolean> {
    this.busy.set(true);
    this.error.set(null);
    try {
      this.show(await work());
      this.changed.set(true);
      this.toasts.success(done);
      return true;
    } catch (e) {
      this.error.set(readApiError(e));
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  protected async suspend(d: WorkspaceDetailDto): Promise<void> {
    const answer = await this.dialogs.prompt({
      title: `Suspend ${d.name}?`,
      message: `All ${d.memberCount} member${d.memberCount === 1 ? '' : 's'} are signed out at once and cannot sign in until you reactivate it.`,
      confirmText: 'Suspend',
      fields: [
        {
          key: 'reason',
          label: 'Reason',
          required: true,
          multiline: true,
          maxLength: 500,
          placeholder: 'e.g. Invoice INV-2026-0412 unpaid for 45 days',
        },
      ],
    });
    if (!answer) return;
    await this.run(
      () => firstValueFrom(this.api.suspend(d.id, { reason: answer['reason'].trim() })),
      `${d.name} is suspended.`,
    );
  }

  protected async reactivate(d: WorkspaceDetailDto): Promise<void> {
    if (
      !(await this.dialogs.confirm({
        title: `Reactivate ${d.name}?`,
        message: 'Its members can sign in again straight away.',
        confirmText: 'Reactivate',
      }))
    )
      return;
    await this.run(() => firstValueFrom(this.api.reactivate(d.id)), `${d.name} is active again.`);
  }

  protected async assignPlan(d: WorkspaceDetailDto): Promise<void> {
    const input = assignPlanInput(this.form());
    if (typeof input === 'string') {
      this.error.set(input);
      return;
    }
    input.customPlanId = this.selectedCustomPlanId() || undefined;
    const plan =
      this.customPlans().find((p) => p.id === input.customPlanId)?.name ??
      PLAN_OPTIONS.find((p) => p.value === input.plan)?.label ??
      'the plan';
    if (
      !(await this.dialogs.confirm({
        title: `Put ${d.name} on ${plan}${input.isTrial ? ' (trial)' : ''}?`,
        message:
          'The workspace gets the new plan’s features and seats now. Nothing is charged or refunded for the change.',
        confirmText: 'Assign plan',
      }))
    )
      return;
    await this.run(
      () => firstValueFrom(this.api.assignPlan(d.id, input)),
      `${d.name} is on ${plan}.`,
    );
  }

  protected async clearIps(d: WorkspaceDetailDto): Promise<void> {
    await this.run(
      () => firstValueFrom(this.api.clearIpAllowList(d.id)),
      `${d.name} can be used from any address again.`,
    );
  }

  protected async setGrace(d: WorkspaceDetailDto): Promise<void> {
    const rupeesValue = Number(this.graceRupees());
    if (!(rupeesValue >= 0 && rupeesValue <= 100000)) {
      this.error.set('The grace allowance must be from ₹0 to ₹1,00,000.');
      return;
    }
    await this.run(
      () =>
        firstValueFrom(
          this.api.setWalletGrace(d.id, { graceOverdraftInPaise: Math.round(rupeesValue * 100) }),
        ),
      `${d.name} can now go ${rupees(Math.round(rupeesValue * 100))} below zero.`,
    );
  }

  private async loadSwitches(id: string): Promise<void> {
    try {
      this.allSwitches.set(await firstValueFrom(this.switchApi.get(id)));
      this.profiles.set(await firstValueFrom(this.switchApi.getProfiles()));
      const limit = await firstValueFrom(this.switchApi.getEmailLimit(id));
      this.emailLimit.set(limit);
      this.emailCeilingText.set(limit.dailyCeiling ? String(limit.dailyCeiling) : '');
    } catch (e) {
      this.error.set(readApiError(e));
    }
  }

  /** Switches an area off or on. Off: shows what the workspace holds and what goes with it, and asks first. */
  protected async toggleSwitch(d: WorkspaceDetailDto, s: WorkspaceFeatureSwitchDto): Promise<void> {
    this.error.set(null);
    const turningOff = s.enabled;
    const cascade = turningOff ? s.dependents.length > 0 : s.dependsOn.length > 0;
    if (turningOff && !(await this.confirmSwitchOff(d, s))) return;
    this.busy.set(true);
    try {
      const result = await firstValueFrom(
        this.switchApi.setSwitch(d.id, { name: s.name, enabled: !turningOff, cascade }),
      );
      this.allSwitches.set(result.features);
      this.switchNotes.set(result.warnings ?? []);
      this.changed.set(true);
      // The plan table above reads the same switches.
      this.show(await firstValueFrom(this.api.get(d.id)));
      this.toasts.success(
        `${s.displayName}: ${turningOff ? 'off' : 'on'}${result.changed.length > 1 ? ` (with ${result.changed.length - 1} more)` : ''
        }.`,
      );
    } catch (e) {
      this.error.set(readApiError(e));
    } finally {
      this.busy.set(false);
    }
  }

  protected async saveEmailCeiling(d: WorkspaceDetailDto): Promise<void> {
    this.error.set(null);
    const raw = this.emailCeilingText().trim();
    const value = raw === '' ? null : Number(raw);
    if (value !== null && (!Number.isInteger(value) || value < 1 || value > 1_000_000)) {
      this.error.set(
        'Enter a whole number from 1 to 1,000,000, or leave it empty for the default.',
      );
      return;
    }

    this.busy.set(true);
    try {
      const saved = await firstValueFrom(
        this.switchApi.setEmailLimit(d.id, { dailyCeiling: value }),
      );
      this.emailLimit.set(saved);
      this.toasts.success(
        saved.dailyCeiling
          ? `Marketing email is capped at ${saved.dailyCeiling} a day for ${d.name}.`
          : `${d.name} is back on the default daily ceiling.`,
      );
    } catch (e) {
      this.error.set(readApiError(e));
    } finally {
      this.busy.set(false);
    }
  }

  /** Applies a channel profile: says what it turns on and off first, then sets the switches. */
  protected async applyProfile(d: WorkspaceDetailDto, p: ChannelProfileDto): Promise<void> {
    this.error.set(null);
    const names = new Map((this.allSwitches() ?? []).map((s) => [s.name, s.displayName]));
    const list = (keys: string[]) => keys.map((k) => names.get(k) ?? k).join(', ');
    const ok = await this.dialogs.confirm({
      title: `Set ${d.name} to “${p.name}”?`,
      message:
        `${p.description} Turns on: ${p.turnsOn.length ? list(p.turnsOn) : 'nothing'}. ` +
        `Turns off: ${p.turnsOff.length ? list(p.turnsOff) : 'nothing'}. ` +
        'Nothing is deleted; switched-off channels are hidden and their steps are skipped.',
      confirmText: 'Apply',
    });
    if (!ok) return;
    this.busy.set(true);
    try {
      const result = await firstValueFrom(this.switchApi.applyProfile(d.id, { key: p.key }));
      this.allSwitches.set(result.features);
      this.switchNotes.set(result.warnings ?? []);
      this.changed.set(true);
      this.show(await firstValueFrom(this.api.get(d.id)));
      this.toasts.success(
        result.changed.length
          ? `${p.name}: ${result.changed.length} switch${result.changed.length === 1 ? '' : 'es'} changed.`
          : `${p.name}: already set that way.`,
      );
    } catch (e) {
      this.error.set(readApiError(e));
    } finally {
      this.busy.set(false);
    }
  }

  private async confirmSwitchOff(
    d: WorkspaceDetailDto,
    s: WorkspaceFeatureSwitchDto,
  ): Promise<boolean> {
    let holds = '';
    let goes = '';
    try {
      const usage = await firstValueFrom(this.switchApi.getUsage(d.id, s.name));
      const items = usage.items.filter((i) => i.count > 0);
      holds = items.length
        ? ` ${d.name} has ${items.map((i) => `${i.count} ${i.label.toLowerCase()}`).join(', ')}; they are kept but hidden.`
        : ` ${d.name} has nothing in it yet.`;
      if (usage.dependents.length) goes = ` ${usage.dependents.join(', ')} will go off with it.`;
    } catch {
      holds = ' What the workspace holds could not be read; its data is kept either way.';
    }
    return this.dialogs.confirm({
      title: `Switch off ${s.displayName} for ${d.name}?`,
      message: `${s.displayName} disappears from their menu and its work stops.${holds}${goes}`,
      confirmText: 'Switch off',
    });
  }

  protected async setFeature(
    d: WorkspaceDetailDto,
    f: WorkspaceFeatureDto,
    mode: WorkspaceFeatureMode,
  ): Promise<void> {
    const ok = await this.run(
      () => firstValueFrom(this.api.setFeature(d.id, { feature: f.feature, mode })),
      `${featureLabel(f.feature)}: ${MODE_OPTIONS.find((m) => m.value === mode)?.label.toLowerCase()}.`,
    );
    // A refused change leaves the select showing the old value.
    if (!ok) this.detail.set({ ...d });
  }

  protected async checkDatabaseName(d: WorkspaceDetailDto): Promise<void> {
    const name = this.databaseName().trim();
    if (!/^[A-Za-z][A-Za-z0-9_]{0,62}$/.test(name)) {
      this.error.set(
        'Use 1–63 letters, numbers or underscores for the database name, starting with a letter.',
      );
      this.databaseNameAvailability.set(null);
      this.databaseStep.set('idle');
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    this.databaseStep.set('checking');
    this.databaseNameAvailability.set(null);
    try {
      const result = await firstValueFrom(this.api.checkDatabaseName(d.id, { name }));
      this.databaseNameAvailability.set(result);
      this.databaseStep.set(result.isAvailable ? 'available' : 'occupied');
    } catch (e) {
      this.error.set(readApiError(e));
      this.databaseStep.set('failed');
    } finally {
      this.busy.set(false);
    }
  }

  protected async createDatabase(d: WorkspaceDetailDto): Promise<void> {
    const name = this.databaseName().trim();
    if (!this.databaseNameAvailability()?.isAvailable) return;

    this.busy.set(true);
    this.error.set(null);
    this.databaseStep.set('creating');
    try {
      const created = await firstValueFrom(this.api.createDatabase(d.id, { name }));
      this.createdDatabaseLocation.set(created.location ?? name);
      this.createdConnectionStringPreview.set(created.connectionStringPreview ?? null);
      if (created.status !== 'Connected') {
        this.error.set(created.message);
        try {
          const latest = await firstValueFrom(this.api.get(d.id));
          this.show(latest);
          this.changed.set(true);
        } catch {
          // Keep the operation result visible if the new database is not readable yet.
        }
        this.databaseStep.set('failed');
        return;
      }
      this.databaseStep.set('migrating');
      const updated = await firstValueFrom(this.api.migrateDatabase(d.id));
      this.show(updated);
      this.changed.set(true);
      this.databaseStep.set('ready');
      this.databaseNameAvailability.set(null);
      this.toasts.success(`${d.name}'s database is ready and its tables are up to date.`);
    } catch (e) {
      this.error.set(readApiError(e));
      // The database may already have been created before a migration error. Refresh
      // the workspace binding so the operator can retry migrations instead of creating
      // a second database with the same name.
      try {
        const latest = await firstValueFrom(this.api.get(d.id));
        this.show(latest);
        this.changed.set(true);
      } catch {
        // Keep the visible operation status and the original error if the database is
        // not yet ready for normal workspace reads.
      }
      this.databaseStep.set('failed');
    } finally {
      this.busy.set(false);
    }
  }

  protected async migrate(d: WorkspaceDetailDto): Promise<void> {
    const succeeded = await this.run(
      () => firstValueFrom(this.api.migrateDatabase(d.id)),
      `${d.name}'s database is up to date.`,
    );
    this.databaseStep.set(succeeded ? 'ready' : 'failed');
  }

  protected async removeDatabase(d: WorkspaceDetailDto): Promise<void> {
    if (
      !(await this.dialogs.confirm({
        title: `Move ${d.name} back to the shared database?`,
        message:
          'It reads and writes the shared database from now on. Its own database is left as it is, not deleted, and nothing in it is copied back.',
        confirmText: 'Move back',
        tone: 'danger',
      }))
    )
      return;
    await this.run(
      () => firstValueFrom(this.api.removeDatabase(d.id)),
      `${d.name} uses the shared database.`,
    );
  }

  protected async enter(d: WorkspaceDetailDto): Promise<void> {
    if (
      !(await this.dialogs.confirm({
        title: `Enter ${d.name} as its owner?`,
        message:
          'You work inside the workspace with its owner’s access. The owner is told you entered, and everything you do is in their audit log under your name. Use “Return to your account” at the top to come back.',
        confirmText: 'Enter workspace',
      }))
    )
      return;
    this.busy.set(true);
    try {
      await this.switcher.switchTo({ kind: 'ManageWorkspace', tenant: { id: d.id, name: d.name } });
    } catch (e) {
      this.busy.set(false);
      this.error.set(readApiError(e));
    }
  }
}