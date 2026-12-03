# Admin reporting defaults: current month

2026-12-02. Default reporting period is the current Vietnam calendar month.

- Overview: `dashboardDateRange` displays full current month; `dashboardRequestRange` caps actual requests at today. API response dates are checked against requested dates. Full-month reselection works; future-only custom periods display not-started state without requests. Order drilldowns use actual dates.
- Products: default changed from rolling 30 days to current month-to-date, including period sales/revenue.
- Store detail: overview defaults to `days=0` (calendar month); 7/30-day rolling choices remain. Orders tab defaults to current month-to-date. Backend controller default matches.
- Store summary: growth compares total snapshot against beginning-of-month total, with “so với đầu tháng” label.
- Dashboard API: omitted `from` defaults to day 1 of the month containing `to`; explicit dates are preserved.
- Finance and Complaints already defaulted to current month. Explicit all-time management lists and rolling registration/validity filters retain their meaning. No financial writes or schema changes.

Validation: 62 admin tests, TypeScript and scoped ESLint passed; Expo web export completed. Backend: 18 dashboard/store tests plus one dashboard controller regression passed using isolated local PostgreSQL on port 55433. New store/controller regressions failed before their fixes.

Browser: isolated existing preview fixture at localhost:5099 with Expo at :8085. Default full December 1–31 display, actual query December 1–2, 7-day selection and month reselection verified. Desktop and narrow layout had no horizontal overflow; console had no errors/warnings. Fixture data is synthetic; it is not evidence about live production amounts.

Backend changes must be running before the store overview's `days=0` selection works. Existing uncommitted admin layout/session/finance work was preserved. No commit or deployment performed for this adjustment.
