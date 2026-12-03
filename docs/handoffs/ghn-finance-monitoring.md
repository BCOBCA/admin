# GHN finance monitoring — 3 December 2026

The GHN overview has COD collected in the selected period, actual service/shipping fees and adjustments in that period, and outstanding debt. Debt is split into COD GHN owes the platform and fees the platform owes GHN. Opening balances are separate from closing amounts; the two directions are never netted.

`COD_DEBTS` opens collection receivables only. `CARRIER_FEES` shows remaining unpaid fee; its invoice total and paid amount are available in the expanded panel. `CHARGES` shows dated signed fee movements so later invoice corrections appear in their actual period. `SHIPPING_QUOTES` carries forward shipments awaiting actual invoices and displays an explicitly labelled estimate, with zero actual charge. Responsibility metadata alone cannot establish an invoice.

Refund execution stays manual by admin. Approval/reserved deductions do not count as bank cash; shipping detail distinguishes cost allocation, carrier payment, recoveries/debt and customer refund obligations. No real payout is submitted during UI verification.

Verification evidence: admin tests, TypeScript, scoped ESLint and web export; synthetic local browser fixture at desktop 1440px and mobile 390px, including expanded invoice allocation, with no horizontal overflow or console warnings/errors. Backend TRX and synthetic browser results are kept under the workspace `.local/finance-audit-results`. Real GHN statements and bank execution were not exercised.
