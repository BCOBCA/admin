# Admin scaffold

- Independent admin/ project with its own package-lock.json and private GitHub repository: https://github.com/BCOBCA/admin. Default branch: main.
- Expo SDK 58, Expo Router, strict TypeScript, ESLint. Port 8084; launch with `npm run web`.
- Ten blank routes: overview (/), stores, users, products, orders, reviews, support, vouchers, finance, affiliate. Each returns null; root Stack hides its own headers.
- AdminShell supplies a red header and white sidebar using buyer palette tokens. Desktop sidebar is 216px; below 900px the menu opens a dismissible drawer. All ten links reflect the current route. Page contents remain empty.
- No API client, authentication, sample data or environment configuration. No changes to backend, frontend or seller.
- Installed dependencies and aligned react-native-safe-area-context to Expo's expected ~5.11.1. Expo dependency check, TypeScript, lint and web export pass.
- Navigation definitions live in src/navigation/items.ts. Theme tokens in src/theme.ts. Icons use lucide-react-native and the Expo-compatible react-native-svg package.
- Browser verification: ten links appear on desktop, stores navigation updates the URL/title, the active link has aria-current=page and the red-tinted background. At 390px the menu opens and selecting Orders closes it, updates /orders and causes no horizontal overflow. No console errors or API requests after the final fixes.
- Expo SDK 58 Link asChild requires a flattened static child style; use StyleSheet.flatten rather than a style callback or raw array. Restart Metro after installing new dependencies if cached module-resolution errors remain.

- Compact shell: 52px header, 216px sidebar, 38px desktop navigation rows (44px in the touch drawer), 17px icons and 12px navigation labels.
