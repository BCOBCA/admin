# Admin user management

## Purchased order parity

Reuse shop order list/table and read-only detail content for user purchases. List includes recipient/phone, first product image/name, quantity/line count, full order total, localized status and payment/method. Keep independent pagination. Whole row opens `/users/[id]/orders/[orderId]`; back preserves user tab/page, direct entry fallback returns to user's orders tab.

Add no-store admin GET `/api/admin/users/{id}/orders/{orderId}` scoped to that account's User profile and purchased Order.UserId; admin/foreign/missing targets ->404, nonadmin actor ->403. User order list retains existing fields with additive recipient/payment/count fields. User detail shows all order lines across stores, persisted order totals including shipping and shipping discount, payment, recipient, shipments/history. Reuse UI content with explicit shop/user scope labels; never substitute one shop subtotal for the customer total. No editing/actions or database migration.

Implementation slices: backend contracts + scoping/totals regressions; shared list/detail components + protected route and contract tests; TypeScript/lint/build, PostgreSQL tests and browser list/detail/back/refresh/mobile regression. Update handoffs. No automatic commit.

Build `/users` from the supplied reference, with existing admin typography/colors: four live counters (total, active, locked, contact-verified), all/active/locked tabs, debounced search (name/nickname/email/phone), status/contact verification/join date/sort filters and server pagination. A whole row opens protected `/users/[id]` full-screen detail; no right sidebar. Back preserves list state. No bulk/deletion, role/profile edits, password/reset or forced verification.

Accounts shown are nondeleted, nonadministrative platform accounts, including accounts without a profile. Verified means email OR phone verified; expose each flag separately. Detail overview: read-only profile/contact/DOB/join/last-login and lifetime order/completed-value/store/review counts. Independently paged tabs for purchased orders, owned commerce stores, authored reviews (including hidden, labeled), account administration audit history. Store links use existing shop details. No invented login history or destinations to placeholder order screens. All GETs no-store; never return hashes/tokens.

API: Admin/SuperAdmin-only `/api/admin/users` list, `/summary`, `/{id}` detail, PUT `/{id}/status`. Recheck active admin in BLL. Exclude/protect Admin/SuperAdmin targets. Validate bounded filters/pages (list <=50, tabs <=20) and concurrency token/reason. Status update is transactional: account lock + pause owned commerce stores + revoke all refresh families + account/store audit records. Unlock only account, retains revoked sessions and paused shops. Require explicit confirmation/reason in UI for both transitions. Stale token/no-op returns 409 with no side effects. No auth/CORS/schema changes.

Implementation: DTO/interface/controller/service + isolated PostgreSQL regressions; frontend contracts/tests + list hook; summary/filters/table; full detail hook/tabs + confirmation; protected route; QA and handoff. Prefer existing controls, pagination and confirmation components. No dependencies or unrelated formatting/commits.

Validation: admin `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. Backend `.tools/dotnet/dotnet.exe test backend/BCOBCA.Tests/BCOBCA.Tests.csproj --no-restore --filter FullyQualifiedName~AdminUsersTests -m:1 -nr:false` with isolated local PostgreSQL. Browser: list/filter/paging, full-screen navigation/back, independent tabs, empty/error/retry, lock/unlock validation, protected/forbidden cases and 1440/1024/768/390/320px.
