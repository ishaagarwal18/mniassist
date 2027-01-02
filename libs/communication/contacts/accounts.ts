import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, EMPTY, firstValueFrom, map, Subject, switchMap, timer } from 'rxjs';
import { PermissionService } from '@abp/ng.core';
import {
  ExcelExportService,
  FilterService,
  PageService,
  PdfExportService,
  ResizeService,
  SortService,
  ToolbarService,
  TreeGridComponent,
  TreeGridModule,
} from '@syncfusion/ej2-angular-treegrid';
import type { ClickEventArgs } from '@syncfusion/ej2-navigations';

import { NavDrawer } from '@autoreach/layout/nav-drawer';
import {
  AccountRow,
  AccountStore,
  CustomerAccount,
  MAX_ACCOUNT_DEPTH,
  moveProblem,
} from '@autoreach/core/services/account.store';
import { DecisionRole } from '@autoreach/api/contacts';
import type { ContactDto } from '@autoreach/api/contacts/models';
import { ContactService as ContactApi } from '@autoreach/api/contacts/contact.service';
import { CustomerAccountService } from '@autoreach/api/contacts/customer-account.service';
import { ContactService } from '@autoreach/core/services/contact.service';
import { ArContactDialog } from './contact-dialog';
import { readApiError, readError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArAvatar, ArButton, ArDialog, ArIcon, ArState, COMPACT_WIDTH } from '@autoreach/ui';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { registerSyncfusionLicense } from '@autoreach/core/ui/syncfusion-license';
import { ensureSyncfusionTheme } from '@autoreach/core/ui/syncfusion-theme';
import { filterAssignableContacts } from './account-contacts.logic';
import {
  buildAccountTreeRows,
  computeAccountStats,
  computePresetCounts,
  filterAccountTree,
  sanitizeWebsiteUrl,
  type AccountFilterPreset,
  type AccountStats,
  type AccountTreeRecord,
  type PresetCounts,
} from './accounts-tree.logic';

// Register Syncfusion licence before any component constructs
registerSyncfusionLicense();

interface Draft {
  name: string;
  industry: string;
  city: string;
  state: string;
  website: string;
  notes: string;
  /** The account this one sits under; blank for a top-level account. */
  parentId: string;
}

/** Wait this long after the last keystroke before searching. */
const SEARCH_DEBOUNCE_MS = 300;

interface AssignSearch {
  accountId: string;
  query: string;
  delayMs: number;
}

const BLANK: Draft = {
  name: '',
  industry: '',
  city: '',
  state: '',
  website: '',
  notes: '',
  parentId: '',
};

/**
 * Company / plant grouping (M03-11), displayed in a Syncfusion TreeGrid:
 * a group owns companies, a company owns plants, up to five levels. Several contacts on
 * one deal roll up to their account, and a parent's rollup can include every subsidiary
 * beneath it — "how is the whole group doing" without adding the plants up by hand.
 */
@Component({
  selector: 'ar-accounts',
  imports: [
    ArState,
    ArTopbar,
    ArButton,
    ArDialog,
    ArIcon,
    ArAvatar,
    ArContactDialog,
    RouterLink,
    TreeGridModule,
  ],
  providers: [
    PageService,
    SortService,
    FilterService,
    ToolbarService,
    ExcelExportService,
    PdfExportService,
    ResizeService,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  templateUrl: './accounts.html',
  // Split so each part stays under the 16 kB per-stylesheet budget; applied in this order.
  styleUrls: ['./accounts.scss', './accounts-2.scss', './accounts-3.scss'],
})
export class ArAccounts implements OnDestroy {
  @ViewChild('treegrid') treegrid?: TreeGridComponent;

  private readonly router = inject(Router);
  private readonly dialogs = inject(ConfirmService);
  private readonly permissions = inject(PermissionService);
  private readonly store = inject(AccountStore);
  private readonly navDrawer = inject(NavDrawer, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private resizeObserver?: ResizeObserver;
  private readonly onWindowResize = () => this.cardMode.set(window.innerWidth <= COMPACT_WIDTH);

  constructor() {
    this.listenForAssignSearch();
    ensureSyncfusionTheme('grid');
    window.addEventListener('resize', this.onWindowResize);
    afterNextRender(() => {
      if (typeof ResizeObserver !== 'undefined') {
        const card = this.host.querySelector('.acc-table-card');
        if (card) {
          let timer: any;
          this.resizeObserver = new ResizeObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(() => this.recalcGridWidth(), 50);
          });
          this.resizeObserver.observe(card);
        }
      }
    });

    if (this.navDrawer) {
      effect(() => {
        this.navDrawer?.collapsed();
        [50, 150, 300].forEach((delay) => {
          setTimeout(() => this.recalcGridWidth(), delay);
        });
      });
    }
  }

  private recalcGridWidth(): void {
    window.dispatchEvent(new Event('resize'));
    if (this.treegrid) {
      (this.treegrid as any).grid?.refreshHeader();
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.onWindowResize);
  }

  protected readonly canCreate = grantedPolicy('AutoReach.Contacts.Create', this.permissions);
  protected readonly canUpdate = grantedPolicy('AutoReach.Contacts.Update', this.permissions);
  protected readonly canDelete = grantedPolicy('AutoReach.Contacts.Delete', this.permissions);
  protected readonly canView360 = grantedPolicy('AutoReach.Customer360', this.permissions);
  /** Buyers' re-order roles and the company's credit terms. */
  protected readonly canBuyers = grantedPolicy(
    'AutoReach.ReorderPortal.Settings',
    this.permissions,
  );

  // ---- An account's people, from its contact count ------------------------------------
  private readonly contactApi = inject(ContactApi);
  private readonly contactStore = inject(ContactService);
  private readonly customerAccountApi = inject(CustomerAccountService);
  private readonly toast = inject(ToastService);

  protected readonly peopleFor = signal<CustomerAccount | null>(null);
  protected readonly people = signal<ContactDto[]>([]);
  protected readonly peopleTotal = signal(0);
  protected readonly peopleLoading = signal(false);
  protected readonly peopleError = signal<string | null>(null);
  protected readonly peopleSubs = signal(false);
  protected readonly hasSubsidiaryPeople = signal(false);

  // Contact assignment and creation state
  protected readonly contactModalMode = signal<'list' | 'assign'>('list');
  protected readonly assignSearchTerm = signal('');
  protected readonly assignSearching = signal(false);
  private readonly assignSearch$ = new Subject<AssignSearch | null>();
  protected readonly allAssignableCandidates = signal<ContactDto[]>([]);
  /** The contacts ticked to assign in one go. Stays ticked while the search changes. */
  protected readonly picked = signal<ReadonlySet<string>>(new Set());
  protected readonly assigning = signal(false);
  protected readonly pickedCount = computed(() => this.picked().size);
  protected readonly allPicked = computed(() => {
    const shown = this.allAssignableCandidates();
    return shown.length > 0 && shown.every((c) => !!c.id && this.picked().has(c.id));
  });
  protected readonly contactDialogOpen = signal(false);

  // ---- TreeGrid settings, presets & state ---------------------------------------------
  protected readonly activePreset = signal<AccountFilterPreset>('all');
  protected readonly searchQuery = signal('');
  protected readonly pageSettings = { pageSize: 20, pageSizes: [10, 20, 50, 100] };
  protected readonly toolbarOptions: string[] = [];
  protected readonly filterSettings = { type: 'Menu' as const };

  /** Full unfiltered hierarchical dataset */
  protected readonly allTreeData = computed<AccountTreeRecord[]>(() =>
    buildAccountTreeRows(this.store.all(), this.store.rows()),
  );

  /** Executive KPI metrics for top stats bar */
  protected readonly stats = computed<AccountStats>(() => computeAccountStats(this.store.all()));

  /** Counts for quick filter preset pills */
  protected readonly presetCounts = computed<PresetCounts>(() =>
    computePresetCounts(this.allTreeData()),
  );

  /** Active data bound to Syncfusion TreeGrid */
  protected readonly treeData = computed<AccountTreeRecord[]>(() =>
    filterAccountTree(this.allTreeData(), this.activePreset()),
  );

  /** Under 900px wide the grid gives way to one card per account, as the Contacts grid does (ui/grid.ts COMPACT_WIDTH). */
  protected readonly cardMode = signal(
    typeof window !== 'undefined' && window.innerWidth <= COMPACT_WIDTH,
  );
  private readonly cardLimit = signal(30);

  /** Accounts that match the search box, in tree order. */
  private readonly cardSource = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const rows = this.treeData();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.name, r.industry, r.location, r.address, r.website].some((v) =>
        (v ?? '').toLowerCase().includes(q),
      ),
    );
  });
  protected readonly cardMatches = computed(() => this.cardSource().length);
  protected readonly cardRows = computed(() => this.cardSource().slice(0, this.cardLimit()));

  protected showMoreCards(): void {
    this.cardLimit.update((n) => n + 30);
  }

  protected setPreset(preset: AccountFilterPreset): void {
    this.activePreset.set(preset);
    this.cardLimit.set(30);
  }

  protected onSearch(query: string): void {
    this.searchQuery.set(query);
    this.cardLimit.set(30);
    this.treegrid?.search(query.trim());
  }

  protected clearSearch(): void {
    this.searchQuery.set('');
    this.treegrid?.search('');
  }

  protected expandAll(): void {
    this.treegrid?.expandAll();
  }

  protected collapseAll(): void {
    this.treegrid?.collapseAll();
  }

  protected exportExcel(): void {
    void this.treegrid?.excelExport({ fileName: 'accounts.xlsx' });
  }

  protected exportCsv(): void {
    void this.treegrid?.csvExport({ fileName: 'accounts.csv' });
  }

  protected onToolbarClick(args: ClickEventArgs): void {
    const id = (args.item?.id ?? '').toLowerCase();
    if (id.includes('excelexport')) {
      void this.treegrid?.excelExport({ fileName: 'accounts.xlsx' });
    } else if (id.includes('csvexport')) {
      void this.treegrid?.csvExport({ fileName: 'accounts.csv' });
    }
  }

  protected sanitizeUrl(url?: string): string {
    return sanitizeWebsiteUrl(url);
  }

  protected parentAccountName(parentId: string): string {
    if (!parentId) return 'None (Top-level)';
    const match = this.store.all().find((a) => a.id === parentId);
    return match?.name || parentId;
  }

  protected openPeople(account: CustomerAccount, hasSubsidiaryPeople: boolean): void {
    this.peopleFor.set(account);
    this.hasSubsidiaryPeople.set(hasSubsidiaryPeople);
    this.contactModalMode.set('list');
    // Nobody here but people below: start with them showing.
    this.peopleSubs.set(hasSubsidiaryPeople && account.contactCount === 0);
    void this.loadPeople();
  }

  protected closePeople(): void {
    this.stopAssignSearch();
    this.peopleFor.set(null);
    this.contactModalMode.set('list');
  }

  protected togglePeopleSubs(on: boolean): void {
    this.peopleSubs.set(on);
    void this.loadPeople();
  }

  protected async loadPeople(): Promise<void> {
    const account = this.peopleFor();
    if (!account) return;
    this.peopleLoading.set(true);
    this.peopleError.set(null);
    try {
      const page = await firstValueFrom(
        this.contactApi.getList({
          accountId: account.id,
          includeSubsidiaries: this.peopleSubs(),
          maxResultCount: 100,
          skipCount: 0,
          sorting: 'displayName',
        }),
      );
      this.people.set(page.items ?? []);
      this.peopleTotal.set(page.totalCount ?? 0);
    } catch (e: unknown) {
      this.peopleError.set(readApiError(e, 'The contacts could not be loaded.'));
    } finally {
      this.peopleLoading.set(false);
    }
  }

  protected openAssignContact(): void {
    this.contactModalMode.set('assign');
    this.picked.set(new Set());
    this.assignSearchTerm.set('');
    this.allAssignableCandidates.set([]);
    this.searchAssignable('', 0);
  }

  protected cancelAssign(): void {
    this.stopAssignSearch();
    this.contactModalMode.set('list');
  }

  protected onAssignSearch(query: string): void {
    this.assignSearchTerm.set(query);
    this.searchAssignable(query, SEARCH_DEBOUNCE_MS);
  }

  private searchAssignable(query: string, delayMs: number): void {
    const account = this.peopleFor();
    if (!account) return;
    this.assignSearching.set(true);
    this.assignSearch$.next({ accountId: account.id, query, delayMs });
  }

  /** Drops any search that is waiting or in flight. */
  private stopAssignSearch(): void {
    this.assignSearch$.next(null);
    this.assignSearching.set(false);
  }

  /**
   * switchMap cancels the previous timer and request whenever a new term arrives,
   * so only the latest search can update the list.
   */
  private listenForAssignSearch(): void {
    this.assignSearch$
      .pipe(
        switchMap((search) => {
          if (!search) return EMPTY;
          const { accountId, query, delayMs } = search;
          return timer(delayMs).pipe(
            switchMap(() =>
              this.contactApi.getList({
                filter: query.trim() || undefined,
                maxResultCount: 50,
                skipCount: 0,
              }),
            ),
            map((page) => filterAssignableContacts(page.items ?? [], accountId, query)),
            // Caught inside, so one failed request does not end the search stream.
            catchError((e: unknown) => {
              this.assignSearching.set(false);
              this.toast.error(readApiError(e, 'Could not search contacts.'));
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((matches) => {
        this.allAssignableCandidates.set(matches);
        this.assignSearching.set(false);
      });
  }

  protected isPicked(id?: string | null): boolean {
    return !!id && this.picked().has(id);
  }

  protected togglePicked(id: string | undefined | null, on: boolean): void {
    if (!id) return;
    const next = new Set(this.picked());
    if (on) next.add(id);
    else next.delete(id);
    this.picked.set(next);
  }

  protected pickAll(on: boolean): void {
    const next = new Set(this.picked());
    for (const c of this.allAssignableCandidates()) {
      if (!c.id) continue;
      if (on) next.add(c.id);
      else next.delete(c.id);
    }
    this.picked.set(next);
  }

  /** Assigns every ticked contact to the account in one request. */
  protected async assignPicked(): Promise<void> {
    const account = this.peopleFor();
    const ids = [...this.picked()];
    if (!account || ids.length === 0) return;
    this.assigning.set(true);
    try {
      await firstValueFrom(this.customerAccountApi.setContactAccount(ids, account.id));
      this.store.reload();
      this.toast.success(
        `Assigned ${ids.length} contact${ids.length === 1 ? '' : 's'} to ${account.name}.`,
      );
      this.picked.set(new Set());
      await this.loadPeople();
      this.cancelAssign();
    } catch (e) {
      this.toast.error(readApiError(e, 'Could not assign the contacts to the account.'));
    } finally {
      this.assigning.set(false);
    }
  }

  protected openCreateContact(): void {
    // Utilises the existing contact add-new functionality
    this.contactDialogOpen.set(true);
  }

  protected async onContactCreated(): Promise<void> {
    const account = this.peopleFor();
    if (account) {
      this.store.reload();
      await this.loadPeople();
    }
  }

  protected async unlinkContact(contact: ContactDto): Promise<void> {
    const account = this.peopleFor();
    if (!account || !contact.id) return;
    try {
      await firstValueFrom(this.customerAccountApi.setContactAccount([contact.id], ''));
      this.store.reload();
      this.toast.info(`Unlinked ${contact.displayName || contact.waId} from ${account.name}.`);
      await this.loadPeople();
    } catch (e) {
      this.toast.error(readApiError(e, 'Could not unlink contact.'));
    }
  }

  /** Contacts, filtered to this account. */
  protected openAllOnContacts(account: CustomerAccount): void {
    this.stopAssignSearch();
    this.contactStore.filterByAccount(account.id);
    this.peopleFor.set(null);
  }

  /** "Purchase manager · Purchase": designation and decision role, whichever are known. */
  protected personLine(p: ContactDto): string {
    const role =
      p.role === undefined || p.role === DecisionRole.Unknown
        ? ''
        : (DecisionRole[p.role] ?? '').replace(/([a-z])([A-Z])/g, '$1 $2');
    return [p.designation, role].filter((s) => !!s).join(' · ') || '—';
  }

  protected readonly rows = this.store.rows;
  protected readonly searching = computed(() => this.store.filter().trim().length > 0);
  protected readonly maxDepth = MAX_ACCOUNT_DEPTH;
  protected readonly loading = this.store.loading;

  protected readonly editorOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly draft = signal<Draft>({ ...BLANK });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  /**
   * Accounts the one being edited may sit under: anything that would not create a loop or push the tree past
   * its depth limit. The server checks again — this only keeps the picker from offering a refusal.
   */
  protected readonly parentOptions = computed(() => {
    const id = this.editingId();
    return this.store
      .all()
      .filter((a) => a.id !== id && moveProblem(id, a.id, this.store.all()) === null);
  });

  protected search(term: string): void {
    this.treegrid?.search(term);
  }

  protected patch<K extends keyof Draft>(key: K, value: Draft[K]): void {
    this.draft.update((d) => ({ ...d, [key]: value }));
  }

  protected openNew(parentId = ''): void {
    void this.router.navigate(['/contacts/accounts/new'], {
      queryParams: parentId ? { parentId } : {},
    });
  }

  protected openEdit(a: CustomerAccount): void {
    void this.router.navigate(['/contacts/accounts', a.id, 'edit']);
  }

  protected async save(): Promise<void> {
    const d = this.draft();
    if (!d.name.trim()) {
      this.error.set('A name is required.');
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.store.save(this.editingId(), {
        name: d.name.trim(),
        industry: d.industry.trim() || null,
        city: d.city.trim() || null,
        state: d.state.trim() || null,
        website: d.website.trim() || null,
        notes: d.notes.trim() || null,
        parentAccountId: d.parentId || null,
      });
      this.editorOpen.set(false);
    } catch (e: unknown) {
      this.error.set(readError(e, 'Could not save the account.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(a: CustomerAccount): Promise<void> {
    const subs =
      a.childCount > 0
        ? ` Its ${a.childCount} subsidiar${a.childCount === 1 ? 'y moves' : 'ies move'} up a level.`
        : '';
    if (
      !(await this.dialogs.delete(
        'this account',
        a.name,
        `Its ${a.contactCount} contact(s) will be ungrouped.${subs}`,
      ))
    )
      return;
    await this.store.remove(a.id);
  }

  protected isTopLevel(row: AccountRow): boolean {
    return row.depth === 1;
  }
}