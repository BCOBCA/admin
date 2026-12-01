# Admin marketplace finance


> 2026-12-01: Shipping fees no longer require manual confirmation; recorded amounts become payable automatically. Bank payments remain separate. See [shipping fee handoff](remove-shipping-fee-confirmation.md).

> 2026-12-01: Manual online payment confirmation removed; verified gateway notifications remain authoritative. Shared COD/cash history retained. See [removal handoff](remove-manual-online-receipts.md).
- Shop settlement no longer waits for GHN remittance: after 168-hour protection, confirmed customer payment and no active dispute, the worker credits the wallet. Admin uses READY_TO_SETTLE/PROTECTION/WAITING_PAYMENT instead of a remittance hold. COD receivables remain separate. See `backend/docs/handoffs/settlement-independent-of-remittance.md` in the workspace.

- Latest workflow supersedes the QR flow below: record actual COD receipts under the GHN contract bank arrangement, and record separate fee payments with mandatory proof. See [receipt/payment handoff](carrier-receipts-and-fee-payments.md).

- 30/11/2026: new GHN COD requests/QR, private proof uploads, manual bank confirmation and actor history live in Admin finance. COD receipts are gross; carrier fees are paid separately. See [current COD handoff](../../../docs/handoffs/ghn-cod-admin.md). Removed the old netting entry form; historical reconciliations remain readable.

- FinanceScreen + components/finance implement nine red/white tabs, period vs end-date balances, complete filtered CSV export, reconciliation/fees/compensation, withdrawals and bank audit view, returns/complaints, exception requests, legacy voucher funding review and policy settings.
- Finance detail labels distinguish matched cash from fees, pending credit from debt, and approved compensation from received compensation. Whole rows open detail. Image evidence stays in-app.
- Scope: features/finance.ts, useFinance.ts, services/client.ts idempotency retry, app/finance.tsx and app/complaints.tsx. Shared DateRangePicker now constrains/wraps controls at 320px.
- Verified: 52 tests, TypeScript, lint, web export; Chrome at 320/768/1024/1440, no overflow/page errors. Browser fixtures live in ignored .expo/finance-visual.cjs and never seed application data.
- Deploy with backend additive migrations/API. Full workspace audit: backend/docs/handoffs/marketplace-finance.md. Online payment status is updated by verified gateway notifications; manual COD receipts and bank payouts retain their evidence workflows.
