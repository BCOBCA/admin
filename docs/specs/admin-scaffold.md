# Admin scaffold

## Scope
- Independent Expo SDK 58 / React Native / TypeScript project in admin/, matching the seller application toolchain.
- Routes: / (overview), /stores, /users, /products, /orders, /reviews, /support, /vouchers, /finance and /affiliate.
- Every route renders no page content. Add a shared red header and white sidebar with ten labeled links, active-route highlighting and icons using the buyer app palette. Desktop sidebar stays visible; narrow screens use a menu button and dismissible navigation drawer.
- No page designs, sample data, API calls, authentication, environment variables or backend changes.
- Development server uses port 8084, separate from buyer and seller apps.

## Implementation and acceptance
1. Add package/configuration/entry files. Install dependencies and verify TypeScript and ESLint.
2. Add root layout and blank routes. Verify a web export and direct route loading.
3. Document launch commands, routes and verification in README and handoff. No deployment.

## Navigation increment
1. Add theme tokens and route definitions; install the existing project icon stack.
2. Wrap the router Stack with a responsive admin shell. Links preserve browser navigation, reflect the current URL and close the mobile drawer when selected.
3. Verify desktop and mobile navigation, direct URL reload, empty page content and absence of API requests; run TypeScript, lint and build.
