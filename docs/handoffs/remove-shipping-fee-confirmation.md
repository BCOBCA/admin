# Shipping fee confirmation removed (2026-12-01)

- Overview no longer lists fees awaiting confirmation. Charges show payable/paid, carrier-absorbed or not-yet-shipped status; the detail has no confirm-fee action.
- Additional fees are recorded in one step with one amount and fee type; outbound checkout fees are automatic and cannot be duplicated through this form. Removed the unused legacy fee-payment dialog mode.
- Carrier-period labels describe incurred fees. Recording money paid to GHN still requires the existing bank evidence workflow.
- Backend uses the recorded amount automatically, with pickup/delivery recognition for checkout fees. See [backend handoff](../../../backend/docs/handoffs/remove-shipping-fee-confirmation.md).
- Verified the form with a local synthetic API: one POST with the entered 5,000 VND, no separate confirmation request. TypeScript, lint and 62 admin tests passed.
