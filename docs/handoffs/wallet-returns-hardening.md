# Wallet / returns hardening

- Wallet refund completion calls POST `/admin/refunds/{id}/complete-wallet` with reason. Saved stock decision is read from backend.
- Approved return detail allows editing the restock choice before payment execution; displays all physical return-waybill attempts and cancellation/reconciliation labels. Current-stage deadline replaces initial-response wording.
- Reversed manual outflow detail offers recovery / incorrect-entry reconciliation. Original entry ID, amount, bank reference, proof reference and reason go to cash-receipts. Partial verified amounts and reversed state are visible; backend enforces shared cap and duplicate checks.
- Book reversal alone never represents recovered bank cash. Keep existing compact admin layouts and colors.
- Backend migration and detailed contracts: `backend/docs/handoffs/wallet-returns-hardening.md` in the sibling backend repository.
