# Finance overview layout (2026-12-01)

- `FinanceOverview` now leads with four period metrics. A separate as-of section shows shop balances and actionable outstanding amounts, including prior-period carryover.
- Outstanding COD, GHN fees and compensation open their corresponding carrier sections; refunds and withdrawals open their existing tabs. Customer-payment and cash drilldowns remain available.
- Fees/subsidies/costs are separated from actual payouts. Copy distinguishes gateway-confirmed online payments, historical online bank receipts, internal settlements and bank cash. API calculations and DB are unchanged.
- Empty trend/history use compact messages. Zero-only trend detection retains payment-only and payout-only activity. Currency formatting removes negative zero without changing nonzero outflows or cent precision.
- Overview width is capped at 1440px. Mobile metrics use two columns; balance/followup panels stack. Local styles preserve other finance tabs.

## Verification
- 62 admin tests passed, including negative-zero formatting and empty/payment-only/payout-only trend cases; TypeScript and ESLint passed.
- Web export generated successfully. Synthetic local browser fixtures cover an empty period with 156,000 VND carried shop balance and a populated period with online payments, COD, payouts and pending obligations.
- Desktop and mobile inspected for value hierarchy, empty states, console errors, overflow and fee-navigation behavior. No production requests or financial writes were needed.

Existing manual-online-receipt removal edits in the admin working tree remain intact. Backend was not modified by this layout change.
