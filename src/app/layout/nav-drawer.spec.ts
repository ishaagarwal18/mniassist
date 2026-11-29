import { COLLAPSED_KEY, readSidebarCollapsed } from './nav-drawer';

describe('sidebar folded default', () => {
  afterEach(() => localStorage.removeItem(COLLAPSED_KEY));

  it('starts folded on tablet widths when nothing was chosen', () => {
    expect(readSidebarCollapsed(810)).toBe(true);
    expect(readSidebarCollapsed(1024)).toBe(true);
  });

  it('starts open on laptops and phones (phones use the drawer)', () => {
    expect(readSidebarCollapsed(1100)).toBe(false);
    expect(readSidebarCollapsed(390)).toBe(false);
  });

  it('keeps the person’s own choice at any width', () => {
    localStorage.setItem(COLLAPSED_KEY, '0');
    expect(readSidebarCollapsed(810)).toBe(false);
    localStorage.setItem(COLLAPSED_KEY, '1');
    expect(readSidebarCollapsed(1440)).toBe(true);
  });
});
