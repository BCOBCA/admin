# Referral reward definitions and manual approval

Compact layout refinement: policy-only panels use 12px padding/10px gaps and 14px headings; type selectors use two concise lines, tables use 8px cell padding and merged repeated captions, and editor cards/steps are tighter. Desktop QA monthly table height reduced 836→419px and selectors 111→60px with the same data. Checked policy and edit layouts at 320px without page overflow or console errors; typecheck, targeted lint and web exports passed. Behavior/API unchanged.

## Final workflow
- Policy settings show the current monthly/yearly reward table with names, thresholds, quantities, discount type/value/cap, order minimum, validity and membership level. Editing creates a separate draft with information, reward and review steps.
- Per-tier editor holds local changes until Save. Direct reward entry produces policy JSON only; it does not call voucher creation. Optional catalog lookup requests a maximum of 20 results per page from server search. Opening settings/editor does not fetch the voucher catalog.
- Draft and publication store tiers/bundles in existing JSONB configuration/snapshot columns. Standard presets also contain inline definitions and create no catalog vouchers. Old referenced templates remain supported without being modified.
- Temporary test behavior: publication with a current month/year also follows the immediate current-period path instead of rejecting it as nonfuture. New editor updates default to “Áp dụng ngay kỳ hiện tại (test)”; existing future-dated drafts preserve their schedule. Future publication still schedules normally. The current path updates only an open/unfinalized current period, preserves its ID and qualification gate, and records a new version effective now. Annual qualification must exist before monthly testing. Past/closed results and grants cannot be overwritten. No migration required for this test-mode adjustment.
- Period closure freezes results and grants as AWAITING_APPROVAL. In Trao thưởng, Admin selects a closed period, reviews the entire recipient/reward/value preview, then explicitly confirms. Revision, grant count and total must still match. Approval is audited and repeat-safe; only approved grants may issue or retry.
- Issuance creates ACTIVE owner-bound Vouchers and AVAILABLE UserVouchers. No private award is publicly listed or claimable, including by its owner; it already belongs in that owner's collection. Checkout verifies the actual owner. Waiting/failed history never shows premature codes.
- There is no enrollment step. The unused ReferralParticipants table is removed with an empty-table guard, along with live entity/configuration and enrollment lookups. No replacement legacy JSON column or enrollment table is added. Period/result/grant history is retained.

## Main code
- `src/components/referral-management/ReferralPolicySettings.tsx`, `ReferralPolicyEditor.tsx`, `PolicyRewardCards.tsx`, `PolicyRewardTable.tsx`, `PolicyBundleEditor.tsx`, `InlineRewardEditor.tsx`, `RewardVoucherPicker.tsx`.
- `ReferralGrantsPanel.tsx`, `ReferralAwardPreviewDialog.tsx`: explicit approval, permission-aware retry and refresh while grants are waiting for issuance.
- `src/features/referral-inline-reward.ts`, `referral-voucher-search.ts`, `referral-awards.ts`, `referral-reward-display.ts`.
- Backend partials `ReferralService.TemplateSearch`, `.CurrentPolicyTest`, `.Approvals`, `.Admin`, `.Lifecycle`, `.Presets`; owner-bound catalog/claim/checkout guards in MemberService/OrderService. Buyer history supports definitions and approval states.

## APIs
- `GET /api/admin/referral-reward-templates/search?search=&page=1&pageSize=20&privateOnly=true` (server maximum 50).
- `POST /api/admin/referral-management/policies/presets`: reusable monthly/yearly JSON drafts, no voucher creation.
- `POST /api/admin/referral-management/policies/{id}/apply-current` with expectedRevision.
- `GET /api/admin/referral-management/award-periods?periodType=&month=`.
- `GET /api/admin/referral-management/award-preview?periodId=`.
- `POST /api/admin/referral-management/award-approvals` with periodId, expectedRevision, expectedGrantCount and expectedTotalValue.

## Storage and rollout
- `20261205100000_InlineReferralRewardDefinitions`: grant template FK becomes nullable so definitions need no voucher row. A server-generated DefinitionId keys each inline snapshot. VoucherId stays empty on the definition; issued units have separate real voucher IDs.
- `20261205110000_RequireReferralAwardApproval`: nullable approving-account/time columns and constraint on existing grants; old unapproved PENDING entries move to AWAITING_APPROVAL.
- `20261205120000_DropLegacyReferralParticipants`: remove empty obsolete enrollment table; fail if unexpected rows exist. No new tables or enrollment JSON columns.
- Earlier four policy/evidence migrations remain prerequisites. Stop old worker binaries before migration/deployment so an old process cannot issue through the former automatic path. Update backend and both interfaces together. Do not silently delete unexpected historical rows to force migration.

## Evidence
- Latest UI preference: policy actions display 11px text to the right of their 15px icon and remain borderless, 32px tall. The voucher picker uses the same compact controls, with a short checkmark + Chọn action and a full accessible name per voucher. Typecheck, targeted lint, normal web export and development-browser checks pass.
- Follow-up: icon-only actions are 32px with 15px icons, transparent backgrounds and no border; keyboard focus stays visible. Decorative Lucide SVGs use `aria-hidden`, never the native-only `accessible={false}` prop that React warns about in development. Verified settings and nested voucher-edit dialogs against the actual Expo development server: no warning/error, DOM border 0px and no `svg[accessible]` attributes. Typecheck, targeted lint and normal web export pass.
- Policy actions use Lucide icon buttons with accessible names and native web hover tooltips. Primary save/apply actions keep short labels. Voucher editing shows the edit-specific dialog title; existing field values and cancel behavior are preserved. Verified both dialogs at 320 CSS pixels without horizontal overflow, desktop layout, keyboard return, clean console, typecheck, targeted lint and QA/normal web exports.
- Real isolated QA browser: opening/editing loaded no catalog; picker requested only pageSize=20. Edited Top 1 to two 75,000 rewards, applied to current period and confirmed public program API changed immediately while warehouse count stayed 26 and issued count stayed zero.
- Seeded one closed QA award: preview created zero units; explicit confirmation changed it to approved PENDING; worker then produced exactly two ACTIVE voucher rows and two owner collection rows.
- Desktop reward/review/approval dialogs and 320px editor checked; no page overflow or console errors. Typecheck, targeted lint, Admin tests, backend policy/issuance/privacy regressions and buyer rendering tests pass; final results recorded in the turn report.
- Final Admin validation: 105 tests in 22 suites, typecheck/lint and both QA/normal web exports passed. Buyer approval rendering: 8 targeted tests, typecheck and web export passed; separate private voucher and ordinary checkout compatibility checks passed.
- Final backend run: 83 of 84 cases passed; the remaining test expected 2,500,000 for `(2 × 20,000 + 30,000) × 50`. Correcting that test-only expectation to 3,500,000 produced a passing 1/1 targeted rerun. No runtime calculation change was required. Log: `.local/referral-final-newflow.log`; corrected case: `.local/referral-final-focused-correction.log`.
- QA retirement proof: enrollment table and replacement JSON column both absent; all twelve business-table counts/content fingerprints unchanged. Latest API smoke after retirement still returns two 75,000 rewards for current Top 1.
- Companion backend handoff: `backend/docs/handoffs/referral-manual-award-approval.md`. Only isolated local QA data was changed; no production writes, push or deployment performed.
