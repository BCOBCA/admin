# Admin current reporting period

2026-12-02: the default reporting period throughout admin is the current Vietnam calendar month. Explicit rolling 7/30-day choices retain their labels and behavior. All-time entity lists and current operational queues are not monthly flow reports.

Audit: Finance already defaults to the full month with actual-date API capping; Overview is being aligned. Products defaults to rolling 30 days; store overview and store orders default to rolling 7 days. Complaints already uses the current month. Support/voucher/user/store list filters explicitly state all-time or rolling dates and do not use an implicit reporting period.

Plan:
1. Finish Overview full-month selection and actual-day requests, preserving its existing layout edits.
2. Default Products and store orders to `thisMonth` (actual month-to-date requests); default store overview to calendar month. Extend the existing store detail `days` parameter with `0 = current calendar month`, retaining 7/30. Controller default becomes 0. Store total growth compares the current snapshot against the beginning-of-month snapshot, labelled accordingly.
3. Add regression tests for monthly store summaries/detail boundaries; run relevant backend tests and admin tests/typecheck/lint/export. Preserve explicit filter choices and existing unrelated changes.

The selected month includes its future end on Overview/Finance; reports never request future financial data. A reporting period does not alter voucher validity dates or entity registration dates.
