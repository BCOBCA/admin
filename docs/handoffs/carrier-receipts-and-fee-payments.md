# GHN receipt/payment admin workflow

- Finance → Đối soát vận chuyển retains separate COD receivable and GHN fee payable period balances.
- `CarrierPayments.tsx`: direct received-COD form and separate paid-fee form; allocation picker includes carryover, exact amount verification, Vietnam-local receipt/payment date, bank reference and reason. Fee payment requires an uploaded image and explicit bank verification; COD receipt needs no QR, bank configuration or proof upload.
- `CarrierActions.tsx`: COD receipts, outstanding COD, shipping charges, paid fee documents, claims and historical reconciliations. Newly recorded documents open directly after saving.
- Receipt details show actual ReceivedAt, allocations and actor history. Legacy pending requests can be cancelled to free reserved shipments. Fee details show PaidAt, bank reference, allocation snapshot, proof and confirming actor/recording time; proof views are audited by backend.
- Finance configuration no longer displays a receiving-bank editor; bank arrangement is managed in the GHN contract. Historical QR helpers remain for old-data compatibility and tests, outside the active UI.
- Backend contracts/migration and validation details: `backend/docs/handoffs/carrier-receipts-and-fee-payments.md` in the workspace. Deploy backend plus `20261130063547_CarrierFeePaymentProofs` before the updated admin.
- Verified: typecheck, scoped ESLint, existing Node tests, 7 finance tests, web export and isolated Chromium receipt/payment/proof flows at desktop and 390 px. Proofs/bank transactions in browser verification are fixtures only.
