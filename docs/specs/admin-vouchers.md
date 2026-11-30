# Admin voucher management

## Objective and scope
Build /vouchers from the supplied reference: red title/create action, platform/shop tabs, three pastel summary cards, filters, full-width table, usage progress, lifecycle badges and pagination. Issuer cells must contain text only, no icons.

- Use existing voucher list/stores/detail/disable and admin creation endpoints. Add an optional backwards-compatible admin scope filter to separate platform and shop rows/stats before pagination.
- Existing schema intentionally has no program Name column. Show existing Description as the program description/title; creation saves this field without inventing a separate persisted name.
- Search code/description/shop, status, validity-overlap dates and optional shop. Explicit apply/reset, reset pagination on tab/filter changes.
- Detail opens full content page with rules, usage history, audit and reason-required disable. Create platform vouchers through a validated form; scope StoreId=null, explicit discount/limits/Vietnam times. Preserve shop ownership and existing redemption workflows.
- Keep every table column within available width, stack labeled rows on mobile. Issuer has no icon. No new dependencies/schema changes, deletion or batch mutation.
- No action column: clicking any part of a row/card opens detail, except the independent selection checkbox. Rows support keyboard activation and hover/pressed feedback. Voucher detail facts use flexible equal-width groups with 32px column gaps and 24px row gaps; fields wrap on small screens.

## Plan / acceptance
1. Add/test server scope filter, description search and scoped counts; preserve default ALL for existing clients.
2. Add tested admin voucher response decoders, filtering/progress/date/form helpers.
3. Build list and table matching reference, real create/detail/disable flows and loading/error/empty/retry states.
4. Verify node tests, TypeScript, lint, web export and browser fixtures (platform/shop distinction, issuer without icon, filters, create, detail/disable, mobile). Backend .NET 10 checks when available.

## Structure / conventions / commands
Expo React Native + TypeScript; shared api client, theme, controls, pagination. Feature helpers src/features/vouchers.ts; components src/components/vouchers; screens src/screens. Example: `api.request('/admin/vouchers?' + voucherQuery(filters, range))`.

Admin: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
Backend: `dotnet build BCOBCA.API --no-restore`; AdminVoucherScopeTests requires .NET 10 and isolated PostgreSQL.
