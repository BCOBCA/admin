# Manual online receipts removed (2026-12-01)

- Removed payment-list action and `RECEIPT` mode from `FinanceOperation`; no manual receipt uploads or confirmation requests.
- Customer payment listing and historical online cash/evidence remain readable.
- Backend removes the write API; online payment status comes from verified gateway notifications. Shared COD and cash-report tables are retained.
- See [backend handoff](../../../backend/docs/handoffs/remove-manual-online-receipts.md).
- Verified: 61 admin tests, TypeScript, ESLint and web export; payment list checked in browser on desktop/mobile with synthetic fixtures.
