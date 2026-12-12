# Ví sàn — 12 December 2026

- Compact visual adjustment: page spacing 16/12px, cards 8–12px, 22px balances, 296px side column, 44px ledger rows and 158px chart. Financial behavior and API contracts are unchanged.

- Scope approved in `docs/specs/platform-wallet.md`: real admin UI + backend; manual bank confirmation, no automatic bank transfers. No production migration, push or deployment performed.
- `/platform-wallet` is in the existing protected navigation immediately after Finance. Existing sidebar/drawer active state and root screen registration are reused.
- `src/components/platform-wallet/`: semantic red/green/amber summary, four tabs, period controls, SVG income/cost/cumulative-result chart, grouped holdings, bank management, notices, paginated searchable ledger, request creation/confirmation/cancellation, transaction detail.
- `src/features/platform-wallet.ts`: DTO validation, amount validation, labels, derived voucher budget. `npm run test:wallet` verifies wallet contract and route integration. Existing typecheck/lint/test/build commands remain unchanged.
- Voucher creation displays max discount × finite usage count; the final action explicitly issues and reserves budget. Percent vouchers require a maximum. The derived estimate is not added to voucher storage.
- API base: `/admin/platform-wallet`, `/transactions`, `/bank`, `/requests`, `/requests/{id}/confirm|cancel`. UI uses the real API client and loading/error/empty states. No production fixtures or demo balances.
- Bank confirmation is explicit: request creation alone does not credit a topup; withdrawing reserves immediately, final confirmation records the transfer, cancellation releases. Manual expense is distinct from automatically reported order costs.
- Backend migration: `20261212050341_AddPlatformWallet`. Apply through the normal backend migration process before opening this page against the main DB.
- Existing vouchers without budget rows are reported for review; they are not silently funded using invented historical balances. Admin can disable old offers and issue funded replacements. Newly issued referral reward vouchers also reserve wallet funds; insufficient capital prevents issuance atomically.
- Browser verification used an isolated local PostgreSQL database and synthetic accounts, with the real API + admin. Topup 100,000 VND was confirmed through UI, available increased exactly once; tabs/history/dialogs worked, mobile 320px/390px had no page overflow, console had no errors/warnings.
- Verification artifacts live in ignored `.expo/platform-wallet-*.log` and workspace `.local/platform-wallet-*.log`. Admin regression: 148 existing + 4 wallet tests; typecheck/lint/web export passed. Backend: 13 final wallet tests passed; a prior 28-test wallet/referral regression selection also passed. API Release publish passed. Full backend suite was not run.

## Follow-up constraints
- This wallet is the platform's recorded funds; do not replace bank reconciliation or add customer/seller money to it.
- Preserve the shared `PlatformEconomicEvents` projection: economic postings must never be duplicated when someone later withdraws an already credited user/seller/affiliate balance.
- Holds on legacy/new business liabilities may expose a deficit. UI reports the deficit and blocks new manual spending; do not clamp it to a fabricated zero balance.
