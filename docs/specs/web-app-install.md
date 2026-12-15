# Web app installation and brand icons

## Objective / accepted behavior
Use the owner's supplied circular logo with transparent exterior for browser tabs and installed app icons on buyer, seller and admin. Add “Tải web app” immediately below “Về chúng tôi” on buyer Member, above logout in seller Settings, and above logout in admin account popup. Installation works through browser capabilities on laptops/Android and gives accurate Safari Add to Home Screen guidance on iOS/iPadOS. Already standalone/installed sessions show a disabled installed state. Cancellation or browser failure must never claim successful installation.

## Contract / architecture
Expo SDK 58, React Native, existing icon set; no new dependencies, backend/API or native build changes. Each independent client repo owns the same small installation controller, web bootstrap and platform-specific button. Capture install events at app entry before the menu mounts. Prefer feature-detected navigator.install when available, otherwise the deferred beforeinstallprompt event; invoke from the user gesture with duplicate guards and handle appinstalled/standalone mode. Keep native button a no-op. No persistent account/device data or credentials are stored by this feature.

Use public/index.html for current web.output=single, with a linked manifest, apple-touch-icon and theme/application metadata. Each origin uses its own app identity/name and / start URL/scope, 192/512 PNGs and transparent browser/apple icons. Use no service worker or offline cache: installation does not require it, and authenticated API data remains network-backed. Existing app session and SPA routing remain unchanged.

## Ordered tasks / checkpoints
1. Save transparent image edit and write failing controller tests covering availability, native/deferred installation, cancellation, rejection, duplicate clicks, consumed prompts, installed events and iOS/iPad/Android/desktop guidance. Implement pure controller and early web bootstrap; verify focused tests before UI.
2. Add manifest/icons/SPA HTML and install button/help modal, integrate exact menu locations across three repos. Verify TypeScript/lint, focused UI/order tests and node-based asset validation (actual PNG dimensions/alpha, local paths, manifest and entry links).
3. Export production web bundles for all three apps and inspect emitted HTML/assets. Browser-test synthetic install events, unsupported-browser/iOS guidance, focus/keyboard, installed state, no horizontal overflow at 320/768/1440 and console errors. Review and write concise handoffs. No automatic commit, push or VPS mutation.

## Commands / style
Buyer/seller: node node_modules/vitest/vitest.mjs run tests/web-app-install-button.test.tsx. All three: npm run test:web-app. All: npm run typecheck, scoped node node_modules/eslint/bin/eslint.js, npm run build, npm run test:web-app. Follow existing named exports, React Native StyleSheet and explicit async error state. Boundaries: keep secrets out of public assets/logs, do not modify unrelated menus/auth flows or install dependencies. Real OS installation needs acceptance testing on actual devices; synthetic events cannot prove an OS install.
