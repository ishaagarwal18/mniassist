# AutoReach web (Angular)

Sibling backend: `../autoreach-api` (ABP 10.6 OSS, .NET). See its CLAUDE.md.

## Commands
- Dev server: `npm start` (expects API on https://localhost:44320; keep one port everywhere).
- Tests: `npm test` (or `npm test -- --include=...`). Never bare `npx ng test` — lowercase `d:` cwd breaks Vitest.
- Build: `npx ng build`. Format: `npx prettier --write <files>`.
- Proxy route check: `node scripts/check-proxy-routes.mjs`; after API changes refresh with `--refresh http://localhost:52099`.
- Also: `npm run check:styles`, `npm run check:devices`.
- If the user's `ng serve` is running, don't build/test in this folder (shared `.angular/cache`); use a scratch copy with a node_modules junction.

## Conventions
- Don't commit or push unless asked; when asked, commit as the user with no attribution lines.
- Never print secret values.
- Blank page on 4200 → check what listens on 44320 first.
- `angular.json` serve dev has `prebundle: false, hmr: false` on purpose (duplicate @angular/core). Leave it.
- Screen text: `translate="no"` rule and SCREEN_TEXTS; Ui: keys live in API JSONs (en/hi/mr/gu).
- Avoid shared inline styles in one file (esbuild build hang).
- Production: Lightsail (mniassist.com); staging: staging.mniassist.com.
