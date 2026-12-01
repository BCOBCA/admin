# Admin finance workspace

2026-12-01. Full API, formulas, audit findings, database decision, workflows, validation and 24-case matrix: [backend handoff](../../../backend/docs/handoffs/admin-finance-redesign.md).

- Nine finance destinations under the existing finance sidebar. Preserve other admin navigation and the complete financial configuration UI/logic.
- Overview separates period payment/cash events from carryover shop/carrier balances. Revenue, voucher sponsorship, platform shipping contribution and affiliate cost are separate. Tentative operating result exposes missing cost sources.
- Transactions have classified actual cash, customer payments, internal entries, economic events and adjustments. Shop portfolio includes sales, discounts, fees, entitlement and actual as-of balances; detail tabs keep the selected store.
- Withdrawals/refunds retain existing bank execution/evidence controls and add focused status queues. Refund detail reads original allocations and shipping responsibility split.
- Ten report choices call authenticated APIs; exports download real XLSX containing all filtered rows, with numeric money and safe text. No application mock data or client-side replacement accounting.
- Shared Vietnam presets include yesterday/current week/month/quarter/year/custom. Route changes preserve period/store/payment filters. Operational pending queues include carryover.
- Key new components: FinanceAnalytics, FinanceRecordsTable, FinanceReports, FinancePortfolio, FinanceStoreFilter, FinanceSectionTabs, FinanceRefundBreakdown; finance-export service handles workbook download.
- 64 admin tests, typecheck, lint and Expo web export passed. Real Chrome checks used application services and a disposable local PostgreSQL database, including desktop/mobile views. Configuration files match saved pre-change hashes.
- Unsupported gateway bank settlement feeds, bank opening balance/due-date policies and payment/general-cost ledgers are explicitly shown as missing data. Admin/SuperAdmin remain the operators; user declined an Accountant role.
