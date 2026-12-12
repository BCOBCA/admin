# Admin wallet and return controls v2

Backend contract/schema: `backend/docs/specs/wallet-returns-v2.md` and backend handoff of the same name.

- Platform wallet distinguishes book availability from cash verified with the bank; manual spend dialogs use the verified amount.
- Legacy funding candidates have a review/confirmation dialog. Detail dialogs support one-time manual entry corrections and capped cash receipt confirmation for earned fees/cost recoveries. Neither receipt confirmation nor manual correction invokes bank APIs.
- Wallet history labels reserve movements, corrections and verified cash receipts. Business income/cost excludes topups and withdrawals and nets corrections in their posting period.
- Complaint detail shows initiator side, linked return proof/history and video links. Admin can reply with image/video evidence through CaseThreadReply.
- Return labels include mandatory shop confirmation, carrier creation and pickup stages. Existing finance controls still perform actual refund settlement separately.
- Typecheck, lint, existing tests and wallet tests passed; web export succeeded. Browser verified the synthetic wallet/correction path against local PostgreSQL; no production data changed.
