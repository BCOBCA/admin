# Platform fee settings dialog

The settings page shows the current platform fee percentage and a compact Chỉnh sửa phí action. The input and calculation example appear only in a popup. Opening pre-fills the current saved rate; cancelling discards changes. Lưu makes one existing revision-checked PUT request; success updates the summary and closes the popup. Failure preserves input and shows the error in the popup;409 requires reloading latest configuration. Do not close during an in-flight request or permit duplicate saves.

Reuse StoreDialog and existing percentage parsing/API contract. No backend changes/dependencies. Implement in SettingsScreen.tsx and preserve unrelated admin changes.

Verify existing settings tests, TypeScript/lint, and browser with isolated fixture GET/PUT (never real financial writes). Browser acceptance: no input before edit; correct prefill; invalid rate cannot save; save updates percent immediately and closes; cancel does not update the summary.

Commands from admin:
```
node --experimental-strip-types tests/settings.test.mjs
node node_modules/typescript/bin/tsc --noEmit
node node_modules/eslint/bin/eslint.js app src index.ts
```
