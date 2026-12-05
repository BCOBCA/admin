import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chartMaximum, managementQuery, managementDateRange, readOverview, readManagementPage } from '../src/features/referral-management.ts';
test('chart covers both series, including empty data and exact round boundaries', () => {
  assert.equal(chartMaximum([]), 4);
  assert.equal(chartMaximum([{ total: 0, qualified: 0 }]), 4);
  assert.equal(chartMaximum([{ total: 3, qualified: 1 }]), 4);
  assert.equal(chartMaximum([{ total: 11, qualified: 21 }]), 25);
  assert.equal(chartMaximum([{ total: 5000, qualified: 4000 }]), 5000);
});
test('overview rejects partial graphs and nonnumeric statistics instead of fabricating values', () => {
  const data = { year: 2026, metrics: [{ key: 'total', value: 0, changePercent: null }], months: Array.from({ length: 12 }, (_, month) => ({ month: month + 1, total: 0, qualified: 0 })), scheduled: [], activities: [] };
  assert.equal(readOverview(data).metrics[0].value, 0);
  assert.throws(() => readOverview({ ...data, months: [] }));
  assert.throws(() => readOverview({ ...data, metrics: [{ value: NaN }] }));
});
test('server query safely preserves searches, false filters and page boundaries', () => {
  const query = new URLSearchParams(managementQuery({ search: 'An & Bình', topOnly: false, page: 2, status: '', rank: undefined }));
  assert.equal(query.get('search'), 'An & Bình'); assert.equal(query.get('topOnly'), 'false'); assert.equal(query.get('page'), '2'); assert.equal(query.has('rank'), false);
  assert.throws(() => readManagementPage({ page: 0, pageSize: 20, totalPages: 0, totalItems: 0, items: [] }));
});
test('date filters include the entire final Vietnam calendar day and validate actual dates', () => {
  assert.deepEqual(managementDateRange('2026-12-01', '2026-12-31'), { from: '2026-12-01T00:00:00+07:00', to: '2027-01-01T00:00:00+07:00' });
  assert.equal(managementDateRange('', '2024-02-29').to, '2024-03-01T00:00:00+07:00');
  assert.throws(() => managementDateRange('', '2026-02-29'));
  assert.throws(() => managementDateRange('2026-12-02', '2026-12-01'));
});
