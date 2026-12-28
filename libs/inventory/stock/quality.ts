import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  CalibrationRecordDto,
  NcrSeverity,
  NonConformanceReportDto,
  QualityService,
} from '@autoreach/api/inventory/quality.service';
import { ArButton, ArChip, ArDialog, ArBanner, ArState } from '@autoreach/ui';
import { ArPartPicker, PickedPart } from './part-picker';

type Dialog = 'raise' | 'action' | 'close' | 'calibration' | null;

/** Quality: reports of parts that were not right (a rejected goods receipt raises one itself) and instrument calibration dates. */
@Component({
  selector: 'ar-quality',
  imports: [ArBanner, ArState, ArTopbar, ArButton, ArChip, ArDialog, ArPartPicker, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Quality"
      subtitle="Non-conformance and calibration"
      help="Raise a report when a part is not right, record the cause and the fix, then close it. Calibration shows instruments that are due."
    >
      <a ar-button variant="ghost" routerLink="/stock">Back to stock</a>
      @if (canManage()) {
        <button ar-button type="button" icon="plus" (click)="open('calibration')">
          Record calibration
        </button>
        <button ar-button type="button" variant="primary" icon="plus" (click)="open('raise')">
          Raise a report
        </button>
      }
    </ar-topbar>

    <div class="q ar-scroll">
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      <h2>Calibration due in 30 days</h2>
      <ar-state
        [loading]="loading()"
        [error]="!!loadError()"
        [errorTitle]="loadError()"
        what="calibrations"
        [empty]="!due().length"
        emptyTitle="No instrument is due."
        (retry)="reload()"
      >
        @for (c of due(); track c.id) {
          <p class="row">
            <b class="ar-mono">{{ c.partNumber }}</b> {{ c.name }}
            @if (c.serialNumber) {
              <span class="when">serial {{ c.serialNumber }}</span>
            }
            <ar-chip [tone]="c.daysToDue < 0 ? 'bad' : 'warn'">
              {{
                c.daysToDue < 0
                  ? 'Overdue by ' + -c.daysToDue + ' days'
                  : 'Due in ' + c.daysToDue + ' days'
              }}
            </ar-chip>
          </p>
        }
      </ar-state>

      <h2>Reports</h2>
      <ar-state
        [loading]="loading()"
        [error]="false"
        what="reports"
        [empty]="!reports().length && !loadError()"
        emptyTitle="No reports yet."
        (retry)="reload()"
      >
        @for (r of reports(); track r.id) {
          <section class="card">
            <header>
              <b class="ar-mono">{{ r.number }}</b>
              <ar-chip
                [tone]="r.state === 'Closed' ? 'good' : r.severity === 'Minor' ? 'neutral' : 'bad'"
              >
                {{ r.state === 'ActionAssigned' ? 'Action assigned' : r.state }} · {{ r.severity }}
              </ar-chip>
              @if (r.partNumber) {
                <span class="ar-mono">{{ r.partNumber }}</span>
              }
              @if (r.supplierName) {
                <span>{{ r.supplierName }}</span>
              }
            </header>
            <p>{{ r.description }}</p>
            @if (r.rootCause) {
              <p class="when">Cause: {{ r.rootCause }} · Fix: {{ r.correctiveAction }}</p>
            }
            @if (r.closingNote) {
              <p class="when">Closed: {{ r.closingNote }}</p>
            }
            @if (canManage() && r.state !== 'Closed') {
              <div class="acts">
                <button ar-button type="button" variant="ghost" (click)="open('action', r)">
                  Record cause and fix
                </button>
                <button ar-button type="button" variant="ghost" (click)="open('close', r)">
                  Close
                </button>
              </div>
            }
          </section>
        }
      </ar-state>
    </div>

    @if (dialog(); as d) {
      <ar-dialog [title]="titleOf(d)" (dismiss)="dialog.set(null)">
        @switch (d) {
          @case ('raise') {
            <label class="ar-field">
              <span class="ar-field__label">What is wrong</span>
              <input
                class="ar-field__input"
                [value]="text()"
                (input)="text.set($any($event.target).value)"
              />
            </label>
            <label class="ar-field">
              <span class="ar-field__label">How serious</span>
              <select class="ar-field__input" (change)="severity.set($any($event.target).value)">
                @for (s of severities; track s) {
                  <option [value]="s" [selected]="s === severity()">{{ s }}</option>
                }
              </select>
            </label>
            <ar-part-picker label="Part (optional)" (picked)="part.set($event)" />
            @if (part(); as p) {
              <p class="when">Part: {{ p.partNumber }} {{ p.name }}</p>
            }
          }
          @case ('action') {
            <label class="ar-field">
              <span class="ar-field__label">Root cause</span>
              <input
                class="ar-field__input"
                [value]="text()"
                (input)="text.set($any($event.target).value)"
              />
            </label>
            <label class="ar-field">
              <span class="ar-field__label">Corrective action</span>
              <input
                class="ar-field__input"
                [value]="text2()"
                (input)="text2.set($any($event.target).value)"
              />
            </label>
            <label class="ar-field">
              <span class="ar-field__label">Due on</span>
              <input
                type="date"
                class="ar-field__input"
                [value]="date()"
                (input)="date.set($any($event.target).value)"
              />
            </label>
          }
          @case ('close') {
            <label class="ar-field">
              <span class="ar-field__label">Closing note</span>
              <input
                class="ar-field__input"
                [value]="text()"
                (input)="text.set($any($event.target).value)"
              />
            </label>
          }
          @case ('calibration') {
            <ar-part-picker label="Instrument" (picked)="part.set($event)" />
            @if (part(); as p) {
              <p class="when">Instrument: {{ p.partNumber }} {{ p.name }}</p>
            }
            <label class="ar-field">
              <span class="ar-field__label">Serial number</span>
              <input
                class="ar-field__input"
                [value]="text()"
                (input)="text.set($any($event.target).value)"
              />
            </label>
            <label class="ar-field">
              <span class="ar-field__label">Calibrated on</span>
              <input
                type="date"
                class="ar-field__input"
                [value]="date()"
                (input)="date.set($any($event.target).value)"
              />
            </label>
            <label class="ar-field">
              <span class="ar-field__label">Next due on</span>
              <input
                type="date"
                class="ar-field__input"
                [value]="date2()"
                (input)="date2.set($any($event.target).value)"
              />
            </label>
            <label class="ar-field">
              <span class="ar-field__label">Certificate number</span>
              <input
                class="ar-field__input"
                [value]="text2()"
                (input)="text2.set($any($event.target).value)"
              />
            </label>
          }
        }
        @if (dialogError(); as e) {
          <ar-banner tone="bad">{{ e }}</ar-banner>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="dialog.set(null)">Cancel</button>
          <button ar-button type="button" variant="primary" [disabled]="busy()" (click)="save()">
            {{ busy() ? 'Saving…' : 'Save' }}
          </button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    .q {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2h);
      padding: var(--ar-space-4) var(--ar-space-6);
    }
    h2 {
      margin: var(--ar-space-2) 0 0;
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
    }
    .card {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-3h);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1h);
    }
    .card header,
    .row {
      display: flex;
      gap: var(--ar-space-2h);
      align-items: center;
      flex-wrap: wrap;
      margin: 0;
    }
    .card p {
      margin: 0;
    }
    .when {
      margin: 0;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .acts {
      display: flex;
      gap: var(--ar-space-2);
    }
  `,
})
export class ArQuality {
  private readonly api = inject(QualityService);
  private readonly permissions = inject(PermissionService);
  protected readonly canManage = grantedPolicy('AutoReach.Inventory.Manage', this.permissions);
  protected readonly severities: NcrSeverity[] = ['Minor', 'Major', 'Critical'];

  protected readonly reports = signal<NonConformanceReportDto[]>([]);
  protected readonly due = signal<CalibrationRecordDto[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly dialogError = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly dialog = signal<Dialog>(null);
  protected readonly target = signal<NonConformanceReportDto | null>(null);
  protected readonly text = signal('');
  protected readonly text2 = signal('');
  protected readonly date = signal('');
  protected readonly date2 = signal('');
  protected readonly severity = signal<NcrSeverity>('Minor');
  protected readonly part = signal<PickedPart | null>(null);

  constructor() {
    void this.load();
  }

  protected titleOf(d: Exclude<Dialog, null>): string {
    return {
      raise: 'Raise a report',
      action: 'Cause and corrective action',
      close: 'Close the report',
      calibration: 'Record a calibration',
    }[d];
  }

  protected reload(): void {
    this.loading.set(true);
    void this.load();
  }

  private async load(): Promise<void> {
    this.loadError.set(null);
    try {
      const [reports, due] = await Promise.all([
        firstValueFrom(this.api.getReports()),
        firstValueFrom(this.api.getCalibrationsDue(30)),
      ]);
      this.reports.set(reports);
      this.due.set(due);
    } catch (e: unknown) {
      this.loadError.set(readApiError(e, 'Could not load quality records.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected open(d: Exclude<Dialog, null>, r?: NonConformanceReportDto): void {
    this.dialogError.set(null);
    this.target.set(r ?? null);
    this.text.set('');
    this.text2.set('');
    this.date.set('');
    this.date2.set('');
    this.part.set(null);
    this.severity.set('Minor');
    this.dialog.set(d);
  }

  protected async save(): Promise<void> {
    const d = this.dialog();
    if (!d) return;
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      const t = this.target();
      if (d === 'raise') {
        if (!this.text().trim()) throw new Error('Say what is wrong.');
        await firstValueFrom(
          this.api.raiseReport({
            description: this.text().trim(),
            severity: this.severity(),
            productId: this.part()?.productId ?? null,
          }),
        );
      } else if (d === 'action' && t) {
        if (!this.text().trim() || !this.text2().trim())
          throw new Error('Give the cause and the fix.');
        await firstValueFrom(
          this.api.assignAction(t.id, {
            rootCause: this.text().trim(),
            correctiveAction: this.text2().trim(),
            dueOn: this.date() || null,
          }),
        );
      } else if (d === 'close' && t) {
        await firstValueFrom(this.api.closeReport(t.id, this.text().trim()));
      } else if (d === 'calibration') {
        const p = this.part();
        if (!p || !this.date() || !this.date2())
          throw new Error('Choose the instrument and both dates.');
        await firstValueFrom(
          this.api.recordCalibration({
            productId: p.productId,
            serialNumber: this.text().trim() || null,
            calibratedOn: this.date(),
            nextDueOn: this.date2(),
            certificateNumber: this.text2().trim() || null,
            passed: true,
          }),
        );
      }
      this.dialog.set(null);
      await this.load();
    } catch (e: unknown) {
      this.dialogError.set(
        e instanceof Error && !('error' in e)
          ? e.message
          : readApiError(e, 'That could not be saved.'),
      );
    } finally {
      this.busy.set(false);
    }
  }
}
