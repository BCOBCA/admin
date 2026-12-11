# Finance detail pages

## Result
Financial report card actions open authenticated `/finance/[section]` pages in
AdminShell. Finance remains the active sidebar item. No new sidebar entries.
The former FinanceRecordDialog report overlay has been removed.
Small help/filter dialogs and existing GHN navigation remain available.

## Routing and data
- `features/finance-detail.ts` serializes/validates section, title, dates, status,
  current queue scope, cutoff and return filters. No monetary totals in URLs.
- Page summary is read from the existing insights API. Records use the same
  returned asOf. Direct links/reload do not depend on transient navigation state.
- Back restores overview range and preset. Changing dates clears the old cutoff.
- Historical cutoffs may equal the exclusive next-midnight end of the period.
- Invalid links show a friendly return action before any report API request.
- INTERNAL settlement links start with transactionType=SETTLEMENT_CREDIT.

## UI
FinanceDetailScreen: breadcrumb/back, title/description, period control, cutoff,
summary cards and full-width results. FinanceRecords reuses read/filter/pagination
logic and existing store/shipping detail components. FinanceRecordRow provides
desktop columns, mobile rows and inline expanded metadata. Search returns to
page 1; top totals continue to represent the whole period.
Excel stays hidden via FINANCE_EXCEL_ENABLED=false. No manual refresh button.

## Files
New: app/finance/[section].tsx; screens/FinanceDetailScreen.tsx;
features/finance-detail.ts; FinanceDetailSummary.tsx, FinanceRecords.tsx,
FinanceRecordRow.tsx; tests/finance-detail.test.mjs.
Updated: app/_layout.tsx, FinanceOverviewScreen, npm test command.
Removed: FinanceRecordDialog.tsx after moving the report content to FinanceRecords.

## Verification
Node route tests cover snapshot/return filters, malformed links, negative/zero
payment totals, exclusive historical cutoff and protected stack registration.
Browser QA uses the real AdminShell/screens with local-only API/auth/router
adapters: card navigation, no report modal, row expansion, pagination, search,
method filter/empty state, reload, back filters and historical cutoff.
Checked desktop and 1024/768/375/320 CSS pixels; no horizontal overflow or console
errors. All 142 Admin Node tests passed, including 7 finance route tests;
TypeScript, full lint and Expo web build passed on the final implementation.

No backend, financial workflow, Buyer/Seller, schema or dependency changes.
Existing uncommitted work preserved. No commit or deployment.
