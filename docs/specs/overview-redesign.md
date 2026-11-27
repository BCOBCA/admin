# Admin overview redesign

Match the supplied reference using existing Expo/React Native components and real API data.

- Six metrics: total users, commerce stores, store products, period orders, GMV and platform revenue. GMV retains completed merchandise value net of discount; platform revenue sums recorded settlement fees for completed, non-refunded orders, grouped by settlement creation date. Never estimate it from a configured fee rate.
- Desktop rows: transaction/revenue chart + order status + tasks; recent orders + store status + best sellers. Stack below desktop breakpoint; keep date picker and loading/error/empty states.
- Totals are live snapshots; comparison uses snapshots at range end versus preceding range end (creation timestamps; deletions/current state cannot reconstruct historical status). Store categories are mutually exclusive: pending verification, active, inactive.
- Task queues are live, independent of date range: pending verification stores, pending affiliate withdrawals, pending refunds and unanswered support. Product moderation and violation reporting have no corresponding workflow and display an unavailable marker, never invented counts.
- Add response fields without removing legacy API fields. No schema migration, dependencies or unrelated screen changes.

Plan: extend backend DTO/query + aggregation tests; extend frontend decode contract/tests; implement six-card and two-row layout; verify browser at desktop/mobile and run checks.

Validation: admin `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`; backend `dotnet test BCOBCA.Tests --filter FullyQualifiedName~AdminDashboardTests` using isolated local PostgreSQL.
