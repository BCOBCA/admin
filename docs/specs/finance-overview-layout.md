# Finance overview layout

## Scope
Improve the existing React Native admin overview using current API values and theme. No accounting, database or API changes. Preserve the pending manual-online-receipt UI removal.

## Acceptance
- Lead with customer payments, recorded cash in/out and net movement for the selected period; never describe net movement as bank balance or profit.
- Separate period activity from balances as of `asOf`, including carryover. Show shop available balance prominently.
- Place actionable outstanding balances before secondary analytics. Link to the existing carrier, withdrawal, refund, settlement and shop tabs.
- Distinguish verified online payments from historical online bank receipts. Do not invent bank receipts from webhook captures.
- Separate fees/costs from bank payouts. Render zero outflows as `0 đ`; keep nonzero negative outflows.
- Collapse empty history and zero-only charts into compact empty states. Preserve populated charts and drilldowns.
- Readable on 390px and desktop; no horizontal page overflow.

## Tasks and verification
1. Add focused tests for zero-only trend detection and negative-zero money formatting; run them before/after the change.
2. Recompose `FinanceOverview` with existing components and local styles; update empty trend handling and overview navigation callbacks.
3. Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`; inspect empty and populated local browser fixtures on desktop/mobile. Record results in `docs/handoffs/finance-overview-layout.md`.

## Conventions
Use TypeScript, React Native `StyleSheet`, existing `colors`, `Panel` and `Action`. No new packages, fonts or global finance style changes. Example: `money(p.cashIncoming)` reads the supplied period total directly.
