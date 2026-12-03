# Admin overview

## Scope
Implement the supplied dashboard reference in the existing Expo 58 / React Native app: light header with account controls, pale background, six compact metric cards, red revenue area/line with order bars, order-status doughnut, recent orders and ranked products. Retain sidebar/navigation/authentication. At narrow widths use two metric columns and stack panels; wide tables scroll within their panel.

## Data contract
GET `/api/admin/dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD` (Admin/SuperAdmin only). Dates inclusive in Asia/Ho_Chi_Minh, maximum 93 days. Default UI selection is the full current calendar month (updated 2026-12-02); requests stop at today because the endpoint accepts actual dates only. Use existing authenticated admin API client and envelope; no production sample data.
- Revenue: merchandise value (Subtotal - DiscountAmount) of completed orders created during the selected period, excluding shipping. Orders/new users compare against the immediately preceding equal-length period. Cancellation/return rate includes cancelled/refunded orders; compare relative change. A zero previous baseline has no percentage comparison.
- Active stores and listed products are current snapshots, labelled accordingly; do not invent historical changes.
- Daily points are zero-filled for the selected range. Status buckets cover all orders, including unfamiliar states under processing. Recent five orders and top five completed-order products use the same date range.
- Loading/error/retry/empty states; changing dates cannot display an older response as current. Chart tooltips work by tap/keyboard as well as mouse. Links navigate to existing orders/products routes.

## Work and acceptance
1. Add backend DTO/service/controller/DI and deterministic isolated PostgreSQL tests for authorization, period boundaries, comparisons, group totals, top products and invalid ranges.
2. Add tested date/format/chart helpers, then responsive dashboard components and date-range dialog. No new dependencies; use existing SVG/lucide stack.
3. Connect screen, refine shared header, verify TypeScript/lint/build and existing session tests. Inspect actual browser output at desktop/390px/320px with local test data; record handoff. No deployment or live data mutations.

## Current month default adjustment (2026-12-02)

1. Add tested dashboard helpers for full current-month selection and actual query dates, including Vietnam midnight, leap February and wholly future custom ranges.
2. Initialize Overview with “Tháng này”; reselecting it restores the full calendar month. Keep other presets unchanged, cap API requests at today and compare response dates against those actual request dates. Future-only selections display a not-started state. Order drilldowns use the actual data range.
3. Verify dashboard/finance helper tests, typecheck, scoped lint and web export. Preserve the existing layout edits in this working tree.
