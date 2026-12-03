# Read-only finance overview v2

2026-12-02 customer-payment timing correction: payment tooltip now states that amounts include merchandise and customer-paid shipping after vouchers; online is assigned by successful payment date, COD by successful delivery date. Creation/protection/settlement/remittance dates do not move customer payment periods. Backend totals/daily customer-payment points/drilldowns now share this source; bank cash and evidence-based carrier receivables remain separate. See backend `docs/handoffs/customer-payment-periods.md` for 38 passing checks and read-only validation of the named order.

2026-12-02 compact adjustment: page padding 24→20, section gaps 18→12, card padding 16→12; smaller payment/revenue values and icons, tighter balance/alert rows. Labels, filters, finance data and detail/help actions retained. Typecheck, targeted ESLint, four finance tests and web export passed. Browser reached the login guard; authenticated desktop/mobile visual verification remains unavailable in this session.

2026-12-01. The user explicitly requested a new Finance overview after retiring the former management interface.

## Interface

Restore only `/finance` and its single sidebar entry. New FinanceOverviewScreen matches the supplied reference: three customer payment metrics, revenue/cost summary and three expense sources, GHN period totals, shop obligations, one actual-cash chart and current actionable alerts. No financial write actions, settings screens or old management modules are restored.

Components: FinanceOverviewUI (cards/metrics/tooltips), FinanceCashChart, FinanceRecordDialog (paginated read-only details). Finance overview models validate actual API data; the hook rejects stale request results on period changes. Complaint handling remains independent.

## Calendar behavior

- Reuse the same two-button DateRangePicker as the main Overview. Default is **Tháng này**, the full calendar month: December 1–31 even on December 1, as confirmed by the user.
- Day/yesterday, rolling 7/30 days, full calendar week/month/quarter/year and custom intervals remain available. Dates use the Vietnam calendar and route parameters preserve the selection.
- Do not change the shared dashboard's existing period semantics. Finance-only helpers expand calendar period ends, including leap February and weeks spanning the next year. The chart axis spans the entire selected period; future dates have no plotted values and cannot be selected as actual cash events.
- Existing backend reports reject future query dates. Keep the user's full selection visible but cap API requests at today. State the actual data cutoff, never add fake future events or zero-valued future series. A wholly future custom range displays “Kỳ báo cáo chưa bắt đầu”.
- Growth compares the actual elapsed reporting days with the equally long immediately preceding interval. A positive current value with zero baseline displays “Mới”, not an invented percentage.

## Sources and boundaries

Existing authenticated GET insights/records endpoints only. Monetary totals come directly from backend fields; percentages and date selection are presentation helpers. Cash excludes wallet credits/reservations. Shop figures are as-of balances including carryover. Historical report selection loads today's operational alerts separately; unknown due dates, provider remittance and bank sufficiency are not invented.

GHN has no configured contract cycle in the available read model; its date badge explicitly denotes the selected reporting period. Read-only record dialogs show their actual query window and current statuses; no payment execution is triggered.

No backend, shipping, webhook, settlement, ledger, refund/withdrawal execution, DB or seller/customer application changes. TypeScript allows explicit `.ts` imports for sharing tested date helpers between Node's test runner and Expo; `noEmit` remains inherited from Expo.

## Verification

58 admin tests passed, including calendar month end, leap year, full week/quarter/year, future API capping, zero-baseline comparison, monetary validation and alert deduplication. Typecheck/lint passed; Expo web export completed. Real-service isolated PostgreSQL/Chrome checks covered default December 1–31, historical empty cash, current alerts, record drilldown, desktop and 390px mobile with no overflow or console errors. No backend diff.
