# Order-flow admin integration — 12 December 2026

- Order detail has a GHN recheck action calling `POST /admin/shipments/{id}/recheck`. Success means queued verification, not a fabricated delivery result.
- Refund detail recognizes `UNALLOCATED_PAYMENT`, shows admin-only verified bank proof and exposes financial approval followed by explicit wallet completion. It hides shipping/restock decisions and labels the conversation as buyer-only.
- `PRE_DELIVERY_INCIDENT` and `DELIVERY_FAILED` have explicit display labels.
- Requires backend migration `20261212095432_OrderFlowBankReceiptsAndPolling`. Backend owns source caps, authorization, idempotency and accounting.
- Validated with TypeScript, ESLint, admin test suite, web export and a synthetic browser preview at narrow/desktop widths. No live financial action was performed.
