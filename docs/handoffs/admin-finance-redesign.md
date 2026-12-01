# Admin finance workspace

Retired: the Admin Finance UI has been removed. See [removal handoff](remove-admin-finance-page.md). The notes below describe the former interface.

2026-12-01. Full API, formulas, audit findings, database decision, workflows, validation and 24-case matrix: [backend handoff](../../../backend/docs/handoffs/admin-finance-redesign.md).

- Nine finance destinations inside the finance page. The main sidebar has one Finance entry. Preserve other admin navigation and the complete financial configuration UI/logic.
- Overview separates period payment/cash events from carryover shop/carrier balances. Revenue, voucher sponsorship, platform shipping contribution and affiliate cost are separate. Tentative operating result exposes missing cost sources.
- Transactions have classified actual cash, customer payments, internal entries, economic events and adjustments. Shop portfolio includes sales, discounts, fees, entitlement and actual as-of balances; detail tabs keep the selected store.
- Withdrawals/refunds retain existing bank execution/evidence controls and add focused status queues. Refund detail reads original allocations and shipping responsibility split.
- Ten report choices call authenticated APIs; exports download real XLSX containing all filtered rows, with numeric money and safe text. No application mock data or client-side replacement accounting.
- Shared Vietnam presets include yesterday/current week/month/quarter/year/custom. Route changes preserve period/store/payment filters. Operational pending queues include carryover.
- Key new components: FinanceAnalytics, FinanceRecordsTable, FinanceReports, FinancePortfolio, FinanceStoreFilter, FinanceSectionTabs, FinanceRefundBreakdown; finance-export service handles workbook download.
- 64 admin tests, typecheck, lint and Expo web export passed. Real Chrome checks used application services and a disposable local PostgreSQL database, including desktop/mobile views. Configuration files match saved pre-change hashes.
- Unsupported gateway bank settlement feeds, bank opening balance/due-date policies and payment/general-cost ledgers are explicitly shown as missing data. Admin/SuperAdmin remain the operators; user declined an Accountant role.

## Follow-up: rendering and navigation

- Removed preserved JSX space nodes between conditional siblings in FinancePerformance and FinanceScreen. React Native reports these as unexpected text children of View, even when they appear visually blank.
- Restored the nine navigation buttons inside every finance page; removed the expanded finance submenu from AdminShell. Existing tab changes still preserve period/store/payment filters.
- Added finance-rendering.test.mjs to the normal test command. Its JSX text guard reproduced both invalid nodes before the fix and passes afterward.
- Verified 65 admin tests, typecheck, lint and real Expo development-mode rendering with the isolated local finance API. Overview and performance render without console warnings/errors; navigation is inside the page and the sidebar contains only Finance.
