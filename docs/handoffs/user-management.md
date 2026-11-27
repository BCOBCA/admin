# Admin users

- `/users`: live total/active/locked/contact-verified counters, search, status/verification/joined/sort filters, server pagination (8 rows).
- `/users/[id]`: protected full-page detail, read-only profile and contact verification; overview and independently paginated purchased orders, owned stores, reviews (including hidden) and account audit history (10 rows).
- Purchased orders reuse `StoreOrders` with `scope="user"` and full-order totals. Recipient, phone, thumbnail, quantity/line count, statuses and payment method come from API. Clicking opens protected `/users/[id]/orders/[orderId]`.
- User and shop details share `OrderDetailContent` and `ResourceLayout`. User details include every shop's lines plus shipping fee/discount; store details retain store-only totals and labels. Scoped decoder/hook reject mismatched user/order IDs. Back preserves tab/page; direct fallback selects orders tab.
- Root Stack registers each detail route once. `tests/navigation.test.mjs` guards explicit and menu-generated screen-name collisions (Expo dev throws on duplicates).
- List refreshes on return; stale responses discarded. Empty/loading/error/retry states and avatar fallbacks. Store links open existing shop details.
- Lock/unlock uses existing confirmation dialog with mandatory reason and raw `updatedAt` concurrency token. Lock revokes sessions and pauses owned commerce shops. Unlock does not restore sessions or reopen shops. Conflicts refresh data.
- Nondeleted non-admin accounts only; no role/profile/password edits, forced verification, bulk or delete actions.
- Contracts: `src/features/users.ts`; hooks: `useUserManagement`, `useUserDetail`; screens and components under `screens/User*` and `components/users`.
- Validation: npm tests, TypeScript, ESLint, web export; local browser fixtures exercised full-page navigation, list/tab paging, read-only fields, lock/unlock/reason, back/refresh/404 and 1440/1024/768/390/320px layouts. Backend integration tests use isolated PostgreSQL. Browser checks use fixtures, not live accounts.
