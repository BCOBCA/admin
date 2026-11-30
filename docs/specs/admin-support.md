# User feedback inbox

## Objective
Build /support from the supplied reference in the existing red theme. Subject cells are text only. Reuse current user feedback submission/reply workflow; no new conversation model.

## Scope
- Summary cards (all/open/resolved), status tabs, search, actual subject filter, date range and server pagination.
- Compact table and selected row; right detail panel on desktop, stacked detail on smaller screens.
- Detail shows actual GUID-based display code, subject, message, illustration links, existing user file attachments, creation time and admin response.
- Image attachments open an enlarged contain-fit image modal within the page, with loading/error/retry states and close via X, backdrop, or Escape. Opening/closing preserves reply drafts. Illustration links and non-image documents keep their existing external open behavior.
- Reply uses existing PUT /admin/feedbacks/{id}/reply; success marks resolved, notifies user and appears in their feedback history.
- Replies are text only: existing endpoint has no admin upload contract. No dead attachment button, fabricated user/counters or synthetic request numbers.
- API adds admin-only support inbox read endpoint without changing existing feedback DTOs/endpoints. No schema changes/dependencies.

## Plan and acceptance
1. Add validated paginated inbox projection, global status summary and subject options; preserve existing reply transaction/notification.
2. Add tested helpers for content parsing, safe URLs, query construction and response decoding.
3. Build red inbox/table/detail and connect reply; verify selected row, errors, retry, blank/length validation and current-request handling.
4. Verify frontend tests, typecheck, lint, web export and browser fixtures at desktop/mobile. Backend .NET 10 checks when available.

## Conventions and commands
Use existing api client, theme, StoreSelect, DateRangePicker and pagination. New components under src/components/support; helpers under src/features/support.ts. Node tests in tests/support.test.mjs.

Example: `api.request('/admin/support?' + supportQuery(filters))`.

Admin: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
Backend: `dotnet build BCOBCA.API --no-restore`; targeted feedback tests require .NET 10 and isolated PostgreSQL.
