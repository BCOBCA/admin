# Admin product monitoring

## Objective
Implement the supplied product dashboard composition in the existing red admin theme. Use real shop-owned product data. Product details occupy the full content area, reuse the existing detail screen, and return to the product list.

## Scope and boundaries
- Summary: product count, completed units and merchandise revenue in the selected Vietnam date range, published average rating. Violations display unavailable until moderation exists.
- Search, shop/category, effective price, selling status, available stock, sorting and server pagination.
- No action column or per-row statistics shortcut. Every point in a product row, including shop, opens full-page product detail; columns expand to use available width. Keyboard Enter/Space activates the row.
- On product detail, the shop name immediately beneath the page title is red, semibold, and followed by a right arrow. Clicking it opens `/stores?storeId=...` on shop overview. This works from both global product and shop product detail routes; the table remains free of shop buttons.
- Hide the page vertical scrollbar while preserving scrolling. Table columns shrink within the available width without horizontal scrolling; long SKU/name truncate to two lines. Below 700px actual table width, show labeled stacked rows retaining every field.
- Performance tab uses the same filtered products, showing units/revenue/rating. Moderation/history explicitly explain unavailable data; do not invent records or enable mutations.
- Export the current page as CSV on web. No dependencies, schema changes, product edits or moderation mutations.
- Reuse authenticated API client, admin role checks and read-only product detail resource.

## Implementation plan
1. Add validated product query/DTO and read-only backend projection. Verify backend build and focused tests for roles/query boundaries.
2. Add frontend query validation, decoding and tests; connect dashboard filters/table/summary. Verify node tests, typecheck and lint.
3. Reuse full-page product resource with source-aware return link. Verify web build and browser when available.

## Conventions and commands
Expo Router + React Native + TypeScript; existing StoreSelect, DateRangePicker and theme tokens. Feature helpers in src/features/products.ts; UI in src/components/products and src/screens/ProductsScreen.tsx. API contracts in backend/BCOBCA.BLL/DTOs.

Example: `api.request('/admin/products?' + productQuery(filters, range))`.

From admin: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
From backend: `dotnet build BCOBCA.API --no-restore`.

## Acceptance
- Red selected tabs/buttons and responsive layout matching the reference hierarchy, with no right detail drawer.
- Filters apply together, reset page, validate price bounds; errors/loading/empty states and retry are available.
- Summary and rows come from authenticated endpoints, range uses Vietnam boundaries; completed non-refunded orders define sales.
- View action opens existing full product page, back returns to products, including direct access fallback.
- Unavailable moderation data is distinguished from zero.
