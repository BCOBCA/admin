# Admin Finance page removed

Follow-up: the user requested a new read-only overview. See [finance overview v2](finance-overview-v2.md). The former financial management/write UI remains retired.

2026-12-01. Supersedes the finance redesign and the cancelled overview simplification request.

## Removed

- `/finance` route and sidebar entry, FinanceScreen and all finance-only page components, settings UI, analytics, reports, portfolio, bank/transfer screens and workbook download client.
- Finance client models/parsers, finance-only request hook, carrier/finance banking helpers and tests belonging to the removed UI.
- Finance shortcuts for withdrawals/refunds in the main dashboard's task list. Other dashboard statistics remain intact.
- Direct application dependency on toqr; its transitive Expo dependency stays in the lockfile.

## Shared after-sales UI preserved

The old complaints route rendered FinanceScreen in case-management mode. It now uses ComplaintsScreen with complaint-owned CaseDetail, CaseException, CaseRecordsTable, CaseUI, models and request hook. Case evidence, history, original decision payloads, returned-item restocking flag and idempotent exception creation keep the existing endpoints. There are no finance dashboard/report requests in this UI.

Some after-sales APIs retain their existing `/admin/marketplace-finance` URL prefix. These are shared complaint/return/order-lookup operations, not a remaining Finance page. Their backend contracts were deliberately not changed.

## Protected boundary

No backend, seller or customer-app code changed. No DB/data/migration changes. Delivery services, GHN callbacks, online payment verification, COD remittance, settlement workers, ledgers, configurations and withdrawal/refund execution remain untouched. Existing backend read/report services and tests remain available to their shared consumers and financial invariants.

Removing this UI does not cancel existing obligations or perform financial actions; it retires the Admin Finance management interface.

## Verification

- 54 remaining admin tests passed, including complaint decoder/evidence/pagination and removed-route guards; typecheck/lint passed.
- Expo web export completed. Development browser: complaints and return tabs load, exception dialog opens against the real isolated API, no finance sidebar/link, `/finance` resolves to Unmatched Route, no console errors/warnings.
- Backend, seller and customer-app git diffs are empty. Historical financial handoffs describe the retired interface.
