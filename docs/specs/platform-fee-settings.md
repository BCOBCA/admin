# Admin settings: platform fee

## Objective / assumptions
- Add Cài đặt at `/settings` to the authenticated admin sidebar; initially only global platform fee is editable.
- Reuse existing GET/PUT `/admin/settings/platform-fee`. API decimal rate 0–1 maps to UI percent 0–100, at most two decimal places. Both Admin and SuperAdmin are already authorized by the server.
- New settings affect newly created orders only; existing orders retain `PlatformFeeRateSnapshot`. Do not change calculations, settlement rules, schema, dependencies or environment variables.

## Contract and UI
- Read `{platformFeeRate, revision, updatedAt, updatedByAccountId}`; PUT `{platformFeeRate, expectedRevision}`. Validate response before rendering it.
- Loading/error/retry, current rate and update time, editable percent, example fee on 1,000,000 VND, explicit inline confirmation before saving, success feedback.
- Disable duplicate writes and unchanged/invalid saves. On HTTP 409 require reloading the current configuration before saving again; never silently overwrite.
- Responsive form using existing admin colors/components, accessible labels and keyboard controls.

## Plan / tasks
1. Add focused Node tests for percentage boundaries/conversion, response validation and revision preservation; verify failing before implementation.
2. Implement pure feature helpers, then settings screen, route and sidebar entry. Preserve unrelated changes.
3. Run tests, typecheck, lint, web build and browser QA with local fake API (success, validation, conflict, mobile navigation).

## Structure and conventions
- `src/features/settings.ts`: explicit types and validation, e.g. `platformFeeInput('5,25', config)` returns decimal `0.0525` with original revision.
- `src/screens/SettingsScreen.tsx`, `app/settings.tsx`, `src/navigation/items.ts`.
- `tests/settings.test.mjs`, docs/handoffs/platform-fee-settings.md.

## Commands / boundaries
- `node --experimental-strip-types tests/settings.test.mjs`
- `npm.cmd test`; `npm.cmd run typecheck`; `npm.cmd run lint`; `npm.cmd run build`.
- No real production setting writes, migrations, commit, push or deployment in this task. Browser saves use local fixture only.
