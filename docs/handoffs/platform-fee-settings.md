# Platform fee settings

- `/settings` appears as **Cài đặt** at the end of admin navigation. The root layout automatically registers navigation routes within the authenticated Stack.Protected group.
- `SettingsScreen` reuses GET/PUT `/admin/settings/platform-fee`; existing backend permits active Admin/SuperAdmin, validates 0–1 with four decimal places, checks revision, and audits updates.
- Percent input 0–100 (two decimal places, dot/comma supported) converts through integer basis points to the API rate. PUT includes the loaded `expectedRevision`.
- Shows current rate/update time, editable rate, fee example on 1,000,000 VND, inline confirmation and success/error feedback. Prevents duplicate/invalid/unchanged writes. HTTP 409 locks editing/saving until current settings are reloaded.
- Existing order snapshots, settlement calculations, backend, database and environment configuration are unchanged. New rate affects orders created after the update, including the existing order-creation snapshot mechanism for payment drafts.
- Validation: 148 admin Node tests, TypeScript, ESLint and web export passed. Real browser local fixture checked 1440px desktop, 375px/320px mobile, percentage preview, save/confirmation, stale-revision rejection/reload and sidebar navigation. Saves used fake local API only, never production.
- No commit, push or deployment in this task. Prior uncommitted admin changes remain intact.
