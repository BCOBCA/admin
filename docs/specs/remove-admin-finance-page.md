# Remove Admin Finance UI

User scope: remove the complete Admin Finance page and its information-fetching code; preserve delivery and platform money-flow logic.

1. Extract the existing complaints/returns UI from the shared FinanceScreen into a standalone ComplaintsScreen, preserving the same after-sales endpoints, decisions, exception requests, evidence and history.
2. Remove the finance route/menu, dashboard shortcuts into that route, all finance-only components, client data models/hooks, exports and obsolete UI tests. Retain only complaint-owned models/requests under complaint-specific names.
3. Leave backend controllers/services, shipping/webhooks, settlement workers, money ledgers, withdrawals/refunds execution, configurations, seller/customer applications and all DB tables/data untouched. Shared backend reads still used by complaints or money-flow validation remain.
4. Validate admin tests/typecheck/lint, app routing and complaints in Chrome; verify backend working tree remains unchanged. Record the removal boundary and the operational finance UI retirement in the handoff.
