# Main overview layout

2026-12-01. OverviewScreen only: remove the recent-orders panel from rendering, move DashboardTasks into its former lower-left position, and expand the trading/revenue chart beside the right-hand order-status panel. The top row uses a 2.6:1 width ratio; the lower row retains tasks/store status/top products. Narrow screens retain the existing stacked layout.

No dashboard API, date filter, metric formula or financial/business logic changes. Preserve the separately pending finance-overview work.

Validation: typecheck/lint passed. Real-service browser DOM confirmed chart width 1193px versus status width 459px, both at y=270; tasks, store status and products align below at y=611. No recent-orders heading, horizontal overflow or console errors/warnings. Screenshot capture stalled and was cancelled; verification used rendered DOM geometry.
