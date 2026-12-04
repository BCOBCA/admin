# Automatic shipping liability — 3 December 2026

- Complaint/refund resolution now accepts one structured cause alongside the business decision, without manual fee amounts. Existing confirmed causes are loaded and retained on subsequent actions.
- Accepted/resolved historical cases show a separate classification panel; finalized classification is read-only, uncertain/carrier conclusions can be completed later. Default evidence is the case itself, with optional supplementary reference.
- Customer-change return classification exposes required policy version, publication/disclosure evidence and Vietnam timestamps. Missing/invalid policy blocks submission; backend validates scope and eligibility.
- UI explains automatic allocation, shop debt, full original shipping refund entitlement for shop/platform fault, and manual refund execution. Unknown fault/carrier incidents remain pending, with no arbitrary withholding.
- New shared draft/decoder: `src/features/shipping-conclusion.ts`. UI: `ShippingConclusionPanel.tsx`, integrated into `CaseDetail.tsx`.
- No live financial writes. Preview `.local/shipping-conclusion-preview.cjs` serves synthetic case data and captures exact request JSON. Mobile viewport 390×844 and desktop verified against exported web bundle.
- Backend routes required: GET/POST `/admin/marketplace-finance/shipping-conclusions/{COMPLAINT|REFUND}/{caseId}`, optional `shippingConclusion` on existing admin decision endpoints.
- Verification logs: `.local/shipping-conclusion-{tests,types,lint,export}.log`; request evidence `.local/shipping-conclusion-requests.json`.
- Result: 74 admin tests passed, typecheck/lint clean, web export succeeded; synthetic complaint submission and retaining a final cause on a pending return verified at 390×844 and 1440×1000, without horizontal document overflow or console errors. Backend related-test aggregation: 145 passed, no unresolved failures; no full-suite pass claimed.
