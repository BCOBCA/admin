# Admin finance reporting — 2026-12-11

Canonical rules and source audit:
`backend/docs/handoffs/admin-finance-reporting-2026-12-11.md` in the workspace.
The new request supersedes counting every payment only after delivery.

Payments retain paid/collection dates, refunds retain successful completion dates,
fees use actual settlement dates, costs retain their obligation dates. Wallet
payments belong to the non-COD group but do not imply bank cash.

Overview now includes refund/net-payment totals, settled fee/cost difference,
GHN period flows/opening debts, shop settlement/payout period flows,
refund/debt balances and payment/economic charts. Gateway/other expense data
remains explicitly unavailable. No aggregate shop available balance is displayed.

Detail requests and Excel exports carry `asOf`; economics also carries
`settledFeesOnly=true`. Summary export returns seven sheets from the backend.
Store details use existing portfolio/history and settlement read endpoints.
GHN navigation carries the selected date range. Existing financial actions are
preserved; no new money-changing operations were added.

Verification: full Node tests, TypeScript, lint, Expo web export; browser QA with
local-only fixtures (desktop/mobile, search/detail/history and date parameters).
No Buyer/Seller changes in this task. Existing unrelated dirty files preserved.
No commit or deployment.

Finance card report popups have since been replaced by protected full pages;
see `finance-detail-pages.md` for routing, retained filters and verification.
Excel controls remain temporarily hidden.
