import { ensureSyncfusionTheme, GRID_HOUSE_STYLE_ID } from './syncfusion-theme';

describe('Syncfusion theme loading', () => {
  afterEach(() => (document.head.innerHTML = ''));

  const ids = () => [...document.head.querySelectorAll('link')].map((l) => l.id);

  it('loads the grid house style right after Syncfusion’s grid CSS, once', () => {
    ensureSyncfusionTheme('grid');
    ensureSyncfusionTheme('grid');
    expect(ids()).toEqual(['sf-theme', 'sf-theme-grid', GRID_HOUSE_STYLE_ID]);
    expect(document.getElementById(GRID_HOUSE_STYLE_ID)?.getAttribute('href')).toBe('ar-grid.css');
  });

  it('adds the house style even when the grid CSS link is already on the page', () => {
    const l = document.createElement('link');
    l.id = 'sf-theme-grid';
    document.head.appendChild(l);
    ensureSyncfusionTheme('grid');
    expect(ids()).toContain(GRID_HOUSE_STYLE_ID);
  });

  it('does not load it on screens without a grid', () => {
    ensureSyncfusionTheme('core');
    ensureSyncfusionTheme('schedule');
    expect(ids()).not.toContain(GRID_HOUSE_STYLE_ID);
  });
});
