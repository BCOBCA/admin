# Affiliate sponsorship dialogs

## Objective and acceptance

- Keep `/affiliate-sponsorships` and its navigation entry removed.
- Create sponsorships from the Affiliate product page in a compact, responsive dialog with grouped fields and a fixed action footer. Preserve validation, preview/confirmation, target selection and the existing write API.
- Start/end inputs retain an editable value and add a right-side calendar icon opening a day/hour/minute picker; Apply writes Vietnam local time, Cancel preserves the field.
- Add a page-level "Lịch sử tài trợ Affiliate" action. Open a read-only dialog listing existing sponsorship programs with their real status, schedule, scope, rate and budget; provide search, status filters and twenty-item pagination.
- History means program records returned by the existing sponsorship listing API, not an audit of individual edits. Never invent missing creation timestamps or transactions.

## Structure and conventions

- `src/components/programs/`: shared sponsorship dialog shell, creation form and history dialog.
- `src/features/affiliate-management.ts`: sponsorship query contract and existing validation.
- `tests/affiliate-management.test.mjs`: query/validation tests; navigation regression preserves removal of the standalone page.
- Use existing React Native, TypeScript and admin color tokens. Example: `new URLSearchParams({ page: String(page), pageSize: '20' })`.

## Ordered tasks

1. Replace the creation dialog layout. Acceptance: no vertical flex-basis gaps, compact inputs, visible footer, preserved confirmation/write behavior. Verify: typecheck, existing sponsorship tests and browser desktop/mobile.
2. Add program history and its page action. Acceptance: real API data, loading/error/retry/empty states, filters reset pagination, no write requests. Verify: query tests and browser navigation, filtering and paging.
3. Verify removed route/menu, document the implementation and run admin checks.

## Commands and verification

- `node --experimental-strip-types tests/affiliate-management.test.mjs`
- `node --experimental-strip-types tests/navigation.test.mjs`
- `npm test`
- `npm run typecheck`
- `npx eslint src/components/programs src/features/affiliate-management.ts src/screens/AffiliateManagementScreen.tsx`
- Browser preview: desktop and 390px mobile, long content, confirmation, history filters/paging, absence of horizontal overflow.

## Boundaries

- Always: retain existing API authentication and request validation, Vietnam timezone and revision semantics; keep source changes within admin UI.
- Ask first: new dependencies, database/schema or financial calculation changes (none needed).
- Never: recreate the removed standalone page, issue real sponsorship writes during preview QA, add fabricated history data to application code or change settlement behavior.

## Completion

- All three tasks completed. Full admin tests, TypeScript, lint and navigation removal checks passed.
- Browser verification covers natural field heights, fixed footer/visible errors, 390px layout, confirmation and mock saving, history details/search/status/empty states and twenty-item pagination. History emits only GET requests.
