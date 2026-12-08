/**
 * Loads Syncfusion's stylesheets (public/vendor/syncfusion/, built by
 * scripts/build-syncfusion-theme.mjs) the first time a Syncfusion-based
 * component renders. They are large, so they stay out of the initial bundle and
 * never load on the public pages. The core bundle holds the theme's variables
 * and the common controls; grid, schedule and kanban are separate bundles that
 * load only on screens that use them. index.html adds the core link early on app
 * pages so a full page load doesn't flash unstyled controls.
 */
export type SyncfusionBundle = 'core' | 'grid' | 'schedule' | 'kanban';

/** Bump with the @syncfusion/* version, or add a suffix when the CSS is rebuilt, so browsers fetch the new files. */
const VERSION = '35.1.37-2';

const FILE: Record<SyncfusionBundle, string> = {
  core: 'syncfusion',
  grid: 'syncfusion-grid',
  schedule: 'syncfusion-schedule',
  kanban: 'syncfusion-kanban',
};

/** The core link's id; index.html uses the same one. */
export const SYNCFUSION_THEME_ID = 'sf-theme';

export function syncfusionThemeHref(bundle: SyncfusionBundle): string {
  return `vendor/syncfusion/${FILE[bundle]}.css?v=${VERSION}`;
}

export function ensureSyncfusionTheme(
  bundle: SyncfusionBundle = 'core',
  doc: Document | undefined = globalThis.document,
): void {
  if (!doc) return;
  if (bundle !== 'core') ensureSyncfusionTheme('core', doc);
  const id = bundle === 'core' ? SYNCFUSION_THEME_ID : `sf-theme-${bundle}`;
  if (doc.getElementById(id)) {
    if (bundle === 'grid') ensureGridHouseStyle(doc);
    return;
  }
  const link = doc.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = syncfusionThemeHref(bundle);
  doc.head.appendChild(link);
  if (bundle === 'grid') ensureGridHouseStyle(doc);
}

/** The house style's link id. */
export const GRID_HOUSE_STYLE_ID = 'ar-grid-style';

/**
 * Our grid frame, pager and empty/error rows (src/styles/grid-house.scss, built as ar-grid.css). Added
 * after Syncfusion's grid CSS so it keeps winning ties, and only on screens that show a grid.
 */
function ensureGridHouseStyle(doc: Document): void {
  if (doc.getElementById(GRID_HOUSE_STYLE_ID)) return;
  const link = doc.createElement('link');
  link.id = GRID_HOUSE_STYLE_ID;
  link.rel = 'stylesheet';
  link.href = 'ar-grid.css';
  doc.head.appendChild(link);
}
