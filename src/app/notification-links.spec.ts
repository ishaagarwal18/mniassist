import { routes } from './app.routes';

describe('notification links', () => {
  const shell = routes.flatMap((r) => r.children ?? []);
  const paths = shell.map((r) => r.path);

  it('has a route for every link a notification can carry', () => {
    for (const p of [
      'contacts/:id',
      'enquiries/:id',
      'inbox/:id',
      'contacts/exports/:id',
      'analytics/quality',
    ]) {
      expect(paths, p).toContain(p);
    }
  });

  it('keeps the catch-all contact link after the real contact pages', () => {
    const at = (p: string) => paths.indexOf(p);
    for (const p of [
      'contacts/new',
      'contacts/segments',
      'contacts/accounts',
      'contacts/duplicates',
    ]) {
      expect(at(p), p).toBeLessThan(at('contacts/:id'));
    }
  });
});
