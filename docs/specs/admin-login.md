# Admin login

## Scope and acceptance
- Add `/login` to the existing Expo Router / React Native app, outside AdminShell.
- Match the supplied red and white reference: brand header, curved red introduction, four benefits, commerce illustration and white login card.
- Vietnamese username/password inputs, password visibility, remember checkbox, forgot-password guidance and empty-field validation. No fake login, credential persistence or API calls: authentication integration is a separate change.
- Preserve all existing admin routes. Stack vertically below 900px, with readable controls and no horizontal overflow at 320px.

## Implementation plan
1. Add route and responsive screen using existing lucide/react-native-svg dependencies; copy the existing seller illustration into admin assets so builds remain independent.
2. Exclude `/login` from the shared navigation shell. Check validation, visibility toggle, checkbox, recovery guidance and keyboard submission in browser.
3. Run `npm run typecheck`, `npm run lint`, `npm run build` in admin; inspect desktop/mobile output and record handoff.

## Conventions and boundaries
Use functional TypeScript components and StyleSheet, as in AdminShell. Keep changes within admin. No new dependencies, backend changes or route authorization in this UI task.
