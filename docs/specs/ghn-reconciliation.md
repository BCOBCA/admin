# Manual GHN reconciliation by period

## Monthly closing update
This supersedes the reference-only settlement range below. Admin now previews and closes an ended calendar month. Closed unpaid debt carries forward; current month COD and actual shipping accrual remain separate. GET `carrier-monthly-position` supplies current debt and close preview; POST `carrier-monthly-closings` checks previous closing and expected COD/fee balances. The payment form fixes its period to the latest closed month (including carried arrears), shows remaining closed debt, rejects overpayment and keeps actual bank dates/fee proof. Historical cash filters only affect history, not current balances. Existing pending commands preserve endpoint/UUID/body for safe replay. Use additive backend `AddCarrierMonthlyClosings` migration before deploying both apps.

## Objective
Admin records the actual COD received from GHN and actual shipping fees paid to GHN against a settlement period. No shipment selection, fee selection, allocation table or automatic hidden assignment. The selected settlement period is a reference on the bank document; aggregate debt and cash flow change on the actual bank date.

## Contract and structure
- Protected `/ghn-reconciliation`; Finance card and debt links navigate here.
- New `POST /admin/marketplace-finance/carrier-period-receipts` and `/carrier-period-fee-payments`: ID, From/To, total Amount, bank reference, actual date, verified-bank checkbox and note; fee payment requires proof. No allocation array.
- DAL additive `IsPeriodReceipt`/`IsPeriodPayment` flags distinguish aggregate transactions from historical allocated records. Migration `20261210025742_AddCarrierPeriodPayments` defaults both flags to false. No new order/payment linkage.
- BLL appends aggregate bank documents, checks admin access, positive integer VND, valid period, actual date after period end, available aggregate debt, unique bank reference, immutable request hash and serializable concurrency.
- Reports include period COD documents once in cash flow and subtract aggregate COD/fee cash once from carrier control accounts. Historical allocated cash remains counted once. Old allocated cash writers share the aggregate limit when period cash exists. Actual closed cash periods remain protected; a closed settlement period may be paid in a later open month.
- Frontend retains only period, actual money, actual date, bank reference, note, fee proof and confirmation. Freeze exact UUID/payload before POST; ambiguous retry uses the same endpoint/body. Old pending allocated commands remain replayable through their original endpoint; new commands use `mode: period` in the local wrapper.

## Verification
`npm test`, `npm run typecheck`, `npm run lint`, `npm run build` in admin. Backend .NET 10 tests use isolated PostgreSQL at localhost:55433, migrated disposable databases; no hosted database writes. Cover aggregate receipts/fees without any lines, old/new coexistence, closed periods, bank dates/timezones, duplicate retries and concurrent payments. Inspect desktop and 320px browser fixture `.tools/carrier-check` with synthetic ledger only.

## Boundaries and rollout
No auth or expense-recognition changes, no bank transfers, no retrospective reassignment to shops. Period cash is global and cannot be attributed to a store filter. Apply the additive migration before deploying the new backend. The configured application database is hosted: only migration files and disposable local test databases are changed during implementation. Do not update the hosted database without deployment authorization.
