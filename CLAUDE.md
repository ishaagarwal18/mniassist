# AutoReach web (Angular)

Sibling backend: `../autoreach-api` (ABP 10.6 OSS, .NET). See its CLAUDE.md.

## Commands
- Dev server: `npm start` (expects API on https://localhost:44320; keep one port everywhere).
- Tests: `npm test` (or `npm test -- --include=...`; paths are relative to `src`, so library specs are `../libs/core/**/*.spec.ts`). Never bare `npx ng test` — lowercase `d:` cwd breaks Vitest.
- Build: `npx ng build`. Format: `npx prettier --write <files>`.
- Regenerating the API clients (`libs/api`): `npm run generate:proxy` with the API running. It generates into `dist/proxy-preview` and leaves `libs/api` alone, then lists the new files; take what you need (new service, enum or DTO plus its index export) and merge by hand, because a full regeneration rewrites hundreds of hand-organised files and does not type-check. `-- --in-place` writes straight into `libs/api`. API URL: `API_URL` or https://localhost:44320 (never production). The ABP generator only knows `src/app/proxy`, so the script links it to the target for the run and removes the link; never run `abp generate-proxy` directly.
- Proxy route check: `node scripts/check-proxy-routes.mjs`; after API changes refresh with `--refresh http://localhost:52099`.
- Also: `npm run check:styles`, `npm run check:devices`.
- `npm run smoke:routes [module]` (dev server running): opens every static route in Edge against a stubbed API and reports routes that do not render, bounce to login or fail to load a chunk; run it after moving or renaming files. Console errors from the stub's empty lists are warnings only. `npm run smoke:slots` (same setup) checks that each of the 9 slot panels (customer 360, enquiry drawer, contacts, inbox, channels, vendor bill, spares) actually appears on its screen.
- If the user's `ng serve` is running, don't build/test in this folder (shared `.angular/cache`); use a scratch copy with a node_modules junction.

## Modules
Every business module is a library in `libs/<module>/` (feature folders `libs/<module>/<feature>/`, its routes file `<module>.routes.ts`), imported as `@autoreach/<module>`. Map: `../autoreach-api/docs/architecture/modules.md`, source of truth `modules.json`, rules in ADR-0001 and ADR-0002. Routes and URLs are unchanged by the grouping.
- Per-module pages (screens, routes, services, tables, dependencies, test commands): `../autoreach-api/docs/modules/<module>.md`, or `python ../autoreach-api/scripts/check-modules.py --module <name>`; WhatsApp across modules: `docs/modules/whatsapp.md`.
- A new feature goes in its module's folder and is added to that module's `web.features` in `modules.json`; a new API-client folder in `libs/api` or `libs/core/services` file needs an entry too. Run `python ../autoreach-api/scripts/check-modules.py` (it fails on unassigned folders, on new wrong-way imports and on deep imports; `--report` shows the table).
- Shared foundation libraries are imported by alias: `@autoreach/api` (generated API clients), `@autoreach/core/*`, `@autoreach/ui`, `@autoreach/layout/*`; `@env/*` is `src/environments`. Layering is one way: api, then core, then ui, then layout; none of them imports a module (specs may, via `@app/*`). The route snapshot is `libs/api/api-routes.snapshot.json`. A module's `core/services` files stay in `libs/core/services` and are only owned by the module in `modules.json`, because `core` itself imports some of them.
- A module imports another module only through its public API, `@autoreach/<module>` (`libs/<module>/index.ts`), never a file inside it, and only modules earlier in the `modules.json` order (platform first). Cross-module deep imports and later-module imports fail `check-modules.py`.
- The app shell (`src/app`) uses two extra entries so it does not pull a whole library into the initial bundle: `@autoreach/<module>/routes` (the module's `<module>Routes`, `<module>Slots` and `<module>Pages`, which are lazy loaders for its public pages) and `@autoreach/<module>/slot` (a module's slot tokens, imported by the modules that provide panels for it).
- Slots: when an earlier module must show a panel a later module owns, it creates a slot (`createSlot`, in `<module>.slot.ts`), renders `<ar-slot>`, and the owning module provides the panel in `<module>.slots.ts`; `src/app/slots.providers.ts` lists them and `src/app/slots.providers.spec.ts` checks every declared panel is provided.
- Routes: each module's routes are in `libs/<module>/<module>.routes.ts` (e.g. `crmRoutes`), spread into the shell's `children` in `app.routes.ts`, which keeps only the front page, sign-in and token-link pages, the shell and the not-found route. A new public marketing page goes in `libs/onboarding/public-pages.routes.ts` (loaded on demand); if its address starts with a new word, add it to `PUBLIC_PAGE_PREFIXES` in `libs/onboarding/pages.ts`. A new screen's route goes in its module's file. Angular matches in order, so keep a catch-all such as `contacts/:id` after its siblings within the file; routes of different modules never share a URL shape. `formPage` is in `libs/layout/route-helpers.ts`.
- Tests: `npm test -- --include=...` paths are relative to `src`, so a library's specs are `../libs/<module>/**/*.spec.ts`.

## Conventions
- Don't commit or push unless asked; when asked, commit as the user with no attribution lines.
- Never print secret values.
- Blank page on 4200 → check what listens on 44320 first.
- `angular.json` serve dev has `prebundle: false, hmr: false` on purpose (duplicate @angular/core). Leave it.
- Screen text: `translate="no"` rule and SCREEN_TEXTS; Ui: keys live in API JSONs (en/hi/mr/gu).
- Avoid shared inline styles in one file (esbuild build hang).
- Production: Lightsail (mniassist.com); staging: staging.mniassist.com.
- Host feature switches: a menu item that belongs to an area the host can switch off takes `area: 'Name'` (see `WorkspaceFeatures.Area` on the API); `PlanService.isSwitchedOff` hides it and `canOpenUrl` refuses its URL. A screen with no menu item goes in `AREA_OF_URL` (`libs/layout/nav-access.guard.ts`). Details in `../autoreach-api/CLAUDE.md`.
