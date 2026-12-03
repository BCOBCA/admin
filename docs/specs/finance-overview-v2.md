# Finance overview v2

Build a new read-only `/finance` overview matching the supplied reference. Restore a single Finance menu entry; do not restore the removed finance management screens, settings UI or financial write operations.

Layout: payment summary (customer/online/COD with real period comparisons), revenue/cost summary (backend fee and recorded expense totals plus three expense details), GHN selected-period summary, shop obligations as-of, one actual bank cash chart, one current actionable queue. Use existing neutral surfaces and red brand accents; green/red communicate cash direction.

Time filter: use the exact two-button Overview DateRangePicker. Default to the full current calendar month, including its future end date (December 1–31, per user clarification). Calendar week/quarter/year also select their full periods; rolling 7/30-day options remain available. Keep Vietnam dates and at most 366 days; persist selection in the route. Existing backend accepts actual dates through today, so cap API requests at today without shortening the selected/displayed period or creating future financial data. A wholly future custom period shows that it has not started. Compare actual payment days with the preceding equally long period; zero baselines must not fabricate growth.

Use existing authenticated GET finance insights/records endpoints. For historical reporting, current alerts load from today's snapshot separately. Labels distinguish period flow, as-of obligations and current operational alerts. GHN contract cycle/due dates are unavailable; label its block as the selected reporting period. Do not fabricate overdue, bank shortage or remittance data.

Card/alert drilldowns open a paginated read-only record dialog; case issues can navigate to the existing complaints screen. Existing backend, delivery, webhook, settlement, money-flow services and DB remain unchanged.

Slices: (1) typed read models, period/growth helpers and focused tests; (2) page, accessible tooltips, responsive cards/chart and real record drilldowns; (3) typecheck/lint/tests/web build and real-service browser checks for dates, empty/populated data, navigation and errors. Update retirement route tests to reflect the explicitly requested new overview.

## Compact layout adjustment (2026-12-02)

Reduce page/section spacing, card padding, metric typography and decorative icons by roughly 15–20%. Preserve all metrics, date filters, details and help actions. Keep responsive wrapping and readable labels; shared date picker and record dialog sizing stay unchanged.

Plan: (1) compact page and overview-only card styles; (2) check types/lint and existing finance tests; (3) inspect desktop/mobile rendering where the authenticated local session is available. No new business logic or dependencies.
