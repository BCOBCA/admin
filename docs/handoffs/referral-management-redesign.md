# Referral management redesign

Latest workflow: see `docs/handoffs/referral-reward-json-and-approval.md` for inline JSON reward definitions, current-period test updates, manual approval before voucher creation and removal of obsolete enrollment storage. That workflow supersedes automatic issuance and template-based presets described in the initial iteration below.

## Delivered
- `src/screens/ReferralProgramsScreen.tsx`: exactly four tabs (overview, leaderboard, grants, policies), supplied page title/subtitle, no manual campaign creation/publication controls or header actions. Existing white AdminShell sidebar/header remain intact.
- `src/components/referral-management/ReferralManagementOverview.tsx`: responsive 2:1 columns, four year-scoped metrics aligned to the chart width, two red chart series for twelve months, year/series filters, hover/focus/touch values, active/upcoming policy and operational activity. No hardcoded statistics or response fixtures in application source.
- `ReferralLeaderboardPanel.tsx`, `ReferralGrantsPanel.tsx`, `ManagementUi.tsx`: server-paged/searchable monthly/year standings, actual policy ranks, global positions, progress, voucher bundles, grant summaries/history/detail and failed-grant retry.
- `ReferralPolicySettings.tsx`, `ReferralPolicyEditor.tsx`, `PolicyRewardTable.tsx`, `PolicyBundleEditor.tsx`: independent annual/monthly version drafts, immutable current policy, future scheduling, before/after comparison, announcement/publication/cancellation, voucher template reuse and derived budgets. Initial setup defaults to the current period; updates default to the next boundary. Configure annual qualification before monthly Top.
- `src/screens/ReferralReferrerScreen.tsx`, `ReferralEvidenceScreen.tsx`; `app/referrals/[id].tsx`, `app/referrals/[id]/invited/[referralId].tsx` and Stack registrations in `app/_layout.tsx`: full-screen referrer/invite details, six actual metrics, paged invite/reward histories, order timeline, audit warnings and review actions. Missing evidence stays unrecorded; sensitive fields are redacted for regular Admin.
- `src/features/referral-management.ts`, `referral-policy-editor.ts`: typed API decoding, safe queries, graph scaling, boundary/configuration/budget validation. `referral-program.ts` gains optional monthly voucher bundles without removing legacy fields.

## Backend contract and migrations
Companion backend handoffs:
- `backend/docs/handoffs/admin-referral-policy-runtime.md`
- `backend/docs/handoffs/admin-referral-management-readmodels.md`

New Admin routes are under `/api/admin/referral-management`: overview, policies (create/update/publication/cancellation), leaderboard, grants, referrers/{id}, referrers/{id}/referrals, referrers/{id}/rewards and referrals/{id}. Existing failed-grant retry and referral review routes are reused with their permission checks.

Apply `20261205025848_VersionReferralPolicies`, `20261205030902_CaptureReferralQualificationAmount`, `20261205033726_CaptureUserRegistrationEvidence` and `20261205034213_IndexUserRegistrationEvidence` before enabling this Admin build on a deployed API. They add policy versions, period policy lineage, nullable registration evidence for all new accounts and referrals, immutable qualifying order amount and filtered device/IP indexes. They do not erase historical results or grant records; destructive downgrade is guarded. User evidence fields are JSON-ignored to prevent accidental exposure through entity responses.

Existing 30-second referral worker now handles policy bootstrap/activation, automatic annual/monthly periods, missed boundaries, qualification, closure, notifications and frozen voucher issuance. Conflicts retry in clean scopes; one failed closure does not block later closures/issuance. Unique annual winners, no retrospective Top entitlements and independent policy minima are preserved.

Buyer integration adds app-generated registration IDs (SecureStore/localStorage), platform metadata and complete monthly voucher bundle rendering/history without changing the existing page design. Server alone captures IP. Explicit trusted proxy configuration is documented in the backend handoff.

## Validation
### Policy usability refinement
- Selected policy type shows its own active rewards, scheduled changes and drafts. Removed duplicate active/configuration/empty panels; history and eligibility guidance expand on demand.
- Exclusive three-step editor: information, reward configuration, review/publication. Draft persistence, cloning, revision checks and publication APIs are retained. Date/name/minimum validation runs before reward setup; complete reward validation runs before review.
- Local row wrappers prevent standalone input `flexBasis` from stretching vertical forms. Condensed reward table combines quantities and per-person values without hiding voucher terms or budgets.
- Verified desktop policy/editor steps, mobile 320px policy/editor layout, API-backed data, keyboard operation, no page overflow and no console warnings/errors. Typecheck, targeted lint, eight policy/management tests and web export passed.

### Module validation
- Admin: all **98 tests in 19 suites passed**; typecheck, ESLint and web export passed. New tests cover query encoding, data decoding, chart scales, Vietnam date boundaries including inclusive final-day filtering, bundle quantities/budgets, Top coverage and Rank thresholds.
- Backend final regression: **83 passed, zero failed/skipped** for Referral, registration and trusted-proxy cases against the isolated PostgreSQL database with all four migrations. Separate focused runs passed: 14 management/read-model cases, 20 policy cases, two additional qualification/closure cases and the registration-evidence migration case. These cover eligibility/cancellation/refund/dispute, concurrency, policy changes, frozen bundles/results, sensitive-access auditing and issuance/closure recovery; counts are not additive because filters overlap.
- Browser used a real local API plus a separate QA-only database: desktop overview, both ranking modes, full-screen referrer/invite detail, policy draft save/comparison/publication with current version preserved, grant empty state and mobile layout verified. No console errors; mobile chart controls and page fit viewport.
- Buyer integration: **92 focused tests across 13 files passed**; typecheck, targeted ESLint and web export passed, retaining the earlier page refinements.
- Invited-user filters derive their UI eligibility state in SQL before paging; timelines expose actual order/delivery/protection/refund/complaint history. Award value sums issued grants only. Historical legacy monthly periods fall back only when no modern period exists, and retain the original rank plus Top rewards; annual results are not invented from old monthly ranks.
- No production migration, deployment, commit or push performed for this redesign. Current normal Admin `.env` still points to the hosted API, which requires the companion backend update. Local `.local/` fixtures/builds are isolated QA artifacts and are not application data.
