# Admin store management

Inline verification documents: entering the verification tab fetches each private document through the existing authenticated endpoint and renders PNG/JPEG previews immediately. Use a full-width license and two identity images side by side on desktop, stacked on mobile; contain the entire image without cropping. Each document has independent loading/error/retry states. PDF keeps the existing document/download viewer. Clicking an image opens the existing viewer without another request. Never expose private storage URLs or persist document contents. Plan: shared payload validator + focused tests; inline document cards; integrate with existing viewer; typecheck/lint/build and browser image/error/mobile checks.

## Direct detail and section pagination

Objective: clicking a store immediately opens the existing full-width detail view on every screen size. Back restores list filters, page and scroll. Do not auto-open the first store or show a side panel/modal.

Contract: detail GET accepts productsPage/ordersPage/reviewsPage/historyPage (default 1), pageSize (default 10, max 20). Keep existing arrays and add pagination metadata per section (page/pageSize/totalItems). Stable newest-first ordering; store scoping and order date range stay unchanged. Clamp pages to the last available page after deletions. Each tab keeps its page; changing the order period resets orders to page 1. Loading/error states must not show rows with the wrong page label.

Plan: (1) regression tests and additive backend contract with bounded Skip/Take; (2) full-width selection plus independent tab pagination and decoder validation; (3) tests/typecheck/lint/export, backend integration and browser verification where available; update handoff. No schema changes or new dependencies.

Acceptance: >20 records remain reachable, page boundaries have no duplicates, empty lists disable navigation, and switching stores resets all section pages.

Full-page detail follow-up: add a visible expand button beside the detail header controls. Expanded mode uses the full admin content area, hides list/counters, and provides back/collapse controls. Keep selected shop, active detail tab, date range and list filters when toggling; reuse existing data and management dialogs. Use two overview columns where space allows, larger information text and responsive stacking. Retain compact review styling. This is a presentation change; existing 20-item preview limits remain explicit.

Review detail follow-up: render customer initial avatar, public nickname, 1–5 stars, content, Vietnam time (`HH:mm dd/MM/yy`) and a nested store response with red left border, store name, content and response time. Reuse visible store-scoped reviews only and retain legacy preview fields; add optional reviewDetails metadata so older API payloads remain readable. No reply editing/moderation in this change.

Activity follow-up: first action toggles pause selling/reopen for this store; second action suspends the owner account (reason and explicit confirmation), revokes every refresh-token family and pauses all commerce stores owned by that account. Pause keeps seller management/order handling available while checkout/public visibility remains blocked. Account suspension prevents reopening; no account unban is implied by reopening a store. Protect administrative accounts from this store-level suspension action. Record audit history and keep UpdatedAt conflict handling. Add owner suspension/action capability flags to store rows; old responses remain readable with the account action disabled.

Implement the supplied reference in the existing admin Expo app. No production seed data, dependencies or database migrations.

Scope: four live summary cards; all/pending/inactive tabs; server-paged search by store/owner/contact; status, verification, joined-date and sort filters; selectable store rows; responsive details panel with overview, verification, products, orders, reviews and audit history. Desktop list/detail split; mobile details in a modal. Preserve overview dashboardStatus deep links.

Backend: Admin/SuperAdmin-only `/admin/stores` list, summary, detail, internal create, edit, activity status and verification review. Recheck active admin in BLL. Search/paging and section previews are bounded. Details return only the selected commerce store. Activity statistics use selected 7/30-day Vietnam boundaries; order merchandise totals come from store-specific SellerOrder rows, not whole multi-store orders. Current product count and ratings labeled accordingly.

Mutations validate lengths/contact fields, require UpdatedAt concurrency token, serialize through store row, and append audit logs with reason. Rejected verification needs a reason; verification does not silently activate a suspended store. Internal creation belongs to the acting admin. Duplicate slugs return 409. No bulk destructive actions.

Plan: DTO/interface/controller + service and isolated PostgreSQL tests; pure frontend contracts/filter tests; table/detail/forms and responsive styling; browser populated/empty/error and action verification; typecheck/lint/tests/web export and handoff.

Commands: admin `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. Backend `.tools/dotnet/dotnet.exe test BCOBCA.Tests/BCOBCA.Tests.csproj --no-restore --filter FullyQualifiedName~AdminStoresTests -m:1 -nr:false` against isolated local PostgreSQL.
