# AutoReach web (Angular)

Sibling backend: `../autoreach-api` (ABP 10.6 OSS, .NET). See its CLAUDE.md.

## Commands
- Dev server: `npm start` (expects API on https://localhost:44320; keep one port everywhere).
- Tests: `npm test` (or `npm test -- --include=...`; paths are relative to `src`, so library specs are `../libs/core/**/*.spec.ts`). Never bare `npx ng test` — lowercase `d:` cwd breaks Vitest.
- Build: `npx ng build`. Format: `npx prettier --write <files>`.
- Proxy route check: `node scripts/check-proxy-routes.mjs`; after API changes refresh with `--refresh http://localhost:52099`.
- Also: `npm run check:styles`, `npm run check:devices`.
- If the user's `ng serve` is running, don't build/test in this folder (shared `.angular/cache`); use a scratch copy with a node_modules junction.

## Modules
Features are grouped by business module: `src/app/features/<module>/<feature>/` (map: `../autoreach-api/docs/architecture/modules.md`, source of truth `modules.json`, rules in ADR-0001). Routes and URLs are unchanged by the grouping.
- Per-module pages (screens, routes, services, tables, dependencies, test commands): `../autoreach-api/docs/modules/<module>.md`, or `python ../autoreach-api/scripts/check-modules.py --module <name>`; WhatsApp across modules: `docs/modules/whatsapp.md`.
- A new feature goes in its module's folder and is added to that module's `web.features` in `modules.json`; a new API-client folder or `core/services` file needs an entry too. Run `python ../autoreach-api/scripts/check-modules.py` (it fails on unassigned folders and on new wrong-way imports; `--report` shows the table).
- Shared foundation libraries sit in `libs/` and are imported by alias: `@autoreach/api` (generated API clients, was `src/app/proxy`), `@autoreach/core/*`, `@autoreach/ui`, `@autoreach/layout/*`; `@env/*` is `src/environments`. Layering is one way: api, then core, then ui, then layout; none of them imports a feature (specs may, via `@app/*`). The snapshot is `libs/api/api-routes.snapshot.json`.
- Routes: each module's screens inside the app shell are in `src/app/features/<module>/<module>.routes.ts` (e.g. `crmRoutes`), spread into the shell's `children` in `app.routes.ts`, which keeps only the public pages, the shell and the not-found route. A new screen's route goes in its module's file. Angular matches in order, so keep a catch-all such as `contacts/:id` after its siblings within the file; routes of different modules never share a URL shape, which is what lets the files be separate. `formPage` is in `src/app/route-helpers.ts`.
- A feature may import features and stores of modules earlier in the module order (platform first), not later ones. Shared UI goes in `ui/` or `layout/`, shared logic in `core/`.
- Moving a module's remaining features into its folder: `node scripts/move-feature-to-module.mjs <module> [--dry-run]` (git mv plus import rewrite), then `npx prettier --write` the touched files, `npx ng build`, `npm test`, `node scripts/check-proxy-routes.mjs`, `npm run check:styles`.

## Conventions
- Don't commit or push unless asked; when asked, commit as the user with no attribution lines.
- Never print secret values.
- Blank page on 4200 → check what listens on 44320 first.
- `angular.json` serve dev has `prebundle: false, hmr: false` on purpose (duplicate @angular/core). Leave it.
- Screen text: `translate="no"` rule and SCREEN_TEXTS; Ui: keys live in API JSONs (en/hi/mr/gu).
- Avoid shared inline styles in one file (esbuild build hang).
- Production: Lightsail (mniassist.com); staging: staging.mniassist.com.
