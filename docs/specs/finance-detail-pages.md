# Finance detail pages

## Objective
Replace financial card report modals with protected `/finance/[section]` pages.
Keep AdminShell/sidebar, financial rules, source APIs, hidden Excel actions and
removed manual refresh button. Small explanations/filter pickers may stay dialogs.

## Route contract
Carry section, title, from/to, status, current, asOf and overview return filters.
Do not pass monetary totals in URLs. Reload/deep-link reads summary from the
existing insights endpoint at the requested cutoff. Validate section, date range,
cutoff and optional store ID before requesting data. Invalid links show a safe
empty/error page with a return link. No new sidebar menu or backend changes.

## Layout
Breadcrumb/back to overview; page title and period control; summary metric cards
where available; white results panel with search, relevant filters, count,
desktop columns/mobile rows, inline expanded details and server pagination.
Store portfolio/history and existing shipping details reuse existing components.

## Plan
1. Test route serialization/validation, snapshot retention, safe return routing,
   negative/zero payment summaries and authenticated stack registration.
2. Add pure finance-detail helpers and protected route; replace overview modal
   selection with navigation. Preserve GHN existing page navigation.
3. Extract reusable report content and add full-page header/metrics/results UI.
4. Verify Node tests, TypeScript, lint, web build, and browser navigation/reload,
   search/filter/pagination, return filters, desktop/mobile and hidden Excel.

## Files and commands
`src/features/finance-detail.ts`, `src/screens/FinanceDetailScreen.tsx`,
`src/components/finance-overview/FinanceRecords.tsx`, `FinanceRecordRow.tsx`,
`app/finance/[section].tsx`, `app/_layout.tsx`, overview screen and tests.
Run `node --experimental-strip-types tests/finance-detail.test.mjs`,
`npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build`.
No migrations, dependencies, financial mutations or Buyer/Seller changes.
