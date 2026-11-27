# Admin store management

## Shop orders date range

Reuse dashboard DateRangePicker in the shop Orders tab: preset dropdown plus visible inclusive date range, today/7-day/30-day/current-month/custom calendar. Default 7 days; keep period across shop/tab/detail navigation. Applying a valid range resets only orders pagination. Overview retains its separate 7/30-day activity selector; products/reviews/history pages remain unchanged.

Append optional `ordersFrom`/`ordersTo` ISO dates to AdminStoreDetailQuery. Both required together, 2000-01-01 through Vietnam today, inclusive 1–93 days. Apply start midnight UTC+7 inclusive/end next midnight exclusive to shop orders only; overview statistics keep the existing `days` contract. Legacy requests without dates preserve old behavior. Order count/page metadata must use filtered orders, including empty results. No mutations, migrations or dependencies.

Plan: query/API range regressions; bounded date validation and filtered order projection/counts; hook period state/page reset and existing picker integration; frontend/backend tests/typecheck/lint/export; browser preset/calendar/cancel/page reset/persistence/mobile verification; handoff.

## Read-only product and order detail pages

From a shop's lists, open protected routes `/stores/[storeId]/products/[id]` and `/stores/[storeId]/orders/[id]`. Match seller detail structure: product gallery + basic summary + information/description/variants/stock tabs + status/date sidebar; order summary + items/notes/history + recipient/payment/shipment sidebar. All content is read-only: no edits, status transitions, cancellation, seller provider or mutation handlers. Back restores the previous shop list; direct links have a shop/tab fallback.

New Admin/SuperAdmin GETs `/admin/stores/{storeId}/products/{id}` and `/admin/stores/{storeId}/orders/{id}` recheck active admin and commerce shop, return 404 for a mismatched resource/shop. Product DTO includes full description, grouped specifications, gallery, all variant activity states, stocks and packaging. Order DTO includes only selected-shop lines, seller subtotal/discount/total, recipient/address/note and parent payment/lifecycle/shipments/history (clearly labeled). Never imply parent delivery charges/total are the shop's charges. Existing seller routes/authorization remain untouched. Limit gallery 20, variants/lines/history 200, shipments 50; show truncation counts when relevant. GET responses use no-store. No dependencies/migrations.

Plan: scoped API contracts/regressions; bounded backend queries; frontend decoding and cancellable request state; protected routes/shared detail layout; gallery/tabs and order panels; list navigation and direct-link fallback; unit/integration/typecheck/lint/export + browser navigation/back/refresh/error/404/mobile/read-only checks; handoff.

## Shop order list redesign

Replace sparse order previews in the shop detail Orders tab with a compact read-only list: code/time, recipient/phone, first product thumbnail/name and scoped line/unit counts, shop merchandise total, Vietnamese order status and payment status/method. Desktop uses aligned columns; small screens use compact stacked rows. Preserve 7/30-day filtering, independent server pagination, explicit loading/error/empty states. Do not introduce order mutation or dead navigation controls.

Add optional `orderDetails` aligned with legacy `orders` on the same bounded page. Totals remain SellerOrder.TotalAmount, items/counts must be restricted to the selected StoreId, and status prefers nonempty seller-order status. Payment status/method describe the parent payment. Exclude unrelated shop items and do not fabricate customer/payment/product data for legacy payloads. No shipment tracking inference from order-wide shipments. Backend authorization remains unchanged. No migration/dependency changes.

Plan: regression tests for scope/amounts/status/image/page alignment; additive DTO/projection; frontend decoder + localized labels; responsive list; typecheck/lint/build, isolated PostgreSQL regression, desktop/mobile browser verification and handoff.

## Read-only shop products

Objective: replace plain product previews with image-led read-only product cards for the selected shop. Include name, SKU, category, brand, base/sale price, stock/reservations/available stock, variant count, status, creation/update dates and a bounded description excerpt. No product mutation controls, forms or requests. Preserve current products pagination, shop scoping and soft-delete filtering.

Contract: add optional `productDetails` to detail response while retaining existing `products` previews. Product metadata uses the same selected page and stable order; primary image first with deterministic fallback, empty URL when absent. Aggregate inventory by product; available stock only from active variants after reservations. Description excerpt max 500 characters. Existing admin authorization stays enforced. No migrations/dependencies.

Plan: backend integration regression + projection; frontend decoder/fallback tests + product cards; typecheck/lint/build, isolated PostgreSQL tests and browser populated/empty/image-error/mobile/pagination/read-only verification. Commands remain the store-management commands below.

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
