import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dateRange, dashboardDateRange, dashboardRequestRange, validateRange, formatDate, money, niceCeiling, smoothLine, decodeDashboard } from '../src/features/dashboard.ts';

test('overview current month includes the full calendar period in Vietnam', () => {
  assert.deepEqual(dashboardDateRange('thisMonth', new Date('2026-12-02T03:00:00Z')), { from: '2026-12-01', to: '2026-12-31' });
  assert.deepEqual(dashboardDateRange('thisMonth', new Date('2026-11-30T18:00:00Z')), { from: '2026-12-01', to: '2026-12-31' });
  assert.deepEqual(dashboardDateRange('thisMonth', new Date('2024-02-10T03:00:00Z')), { from: '2024-02-01', to: '2024-02-29' });
  const now = new Date('2026-12-02T03:00:00Z');
  for (const preset of ['today', 'week', 'month']) assert.deepEqual(dashboardDateRange(preset, now), dateRange(preset, now));
});

test('overview queries only elapsed days without changing the selected month', () => {
  const now = new Date('2026-12-02T03:00:00Z');
  const selected = dashboardDateRange('thisMonth', now);
  assert.deepEqual(dashboardRequestRange(selected, now), { from: '2026-12-01', to: '2026-12-02' });
  assert.equal(selected.to, '2026-12-31');
  const past = { from: '2026-11-01', to: '2026-11-30' };
  assert.deepEqual(dashboardRequestRange(past, now), past);
  assert.equal(dashboardRequestRange({ from: '2026-12-10', to: '2026-12-20' }, now), null);
});

test('date presets follow Vietnam time and cross month boundaries', () => {
  const now = new Date('2026-11-25T18:30:00Z');
  assert.deepEqual(dateRange('today', now), { from: '2026-11-26', to: '2026-11-26' });
  assert.deepEqual(dateRange('week', now), { from: '2026-11-20', to: '2026-11-26' });
  assert.deepEqual(dateRange('month', now), { from: '2026-10-28', to: '2026-11-26' });
  assert.deepEqual(dateRange('thisMonth', now), { from: '2026-11-01', to: '2026-11-26' });
  assert.deepEqual(dateRange('quarter', now), { from: '2026-10-01', to: '2026-11-26' });
  assert.deepEqual(dateRange('year', now), { from: '2026-01-01', to: '2026-11-26' });
});
test('finance permits a full leap year while dashboard retains its shorter range',()=>{
  assert.equal(validateRange('2028-01-01','2028-12-31','2028-12-31',366),'');
  assert.ok(validateRange('2028-01-01','2028-12-31','2028-12-31'));
  assert.ok(validateRange('2027-12-31','2028-12-31','2028-12-31',366));
});

test('finance yesterday and current week use Vietnam calendar dates',()=>{
  const now=new Date('2026-11-29T18:30:00Z');
  assert.deepEqual(dateRange('yesterday',now),{from:'2026-11-29',to:'2026-11-29'});
  assert.deepEqual(dateRange('thisWeek',now),{from:'2026-11-30',to:'2026-11-30'});
});
test('custom dates reject impossible dates, reversed ranges, future and overlong periods', () => {
  for (const [from, to] of [['2026-02-30','2026-03-01'], ['2026-11-25','2026-11-24'], ['2026-01-01','2026-11-26'], ['2026-11-27','2026-11-27']]) assert.ok(validateRange(from, to, '2026-11-26'));
  assert.equal(validateRange('2026-11-01', '2026-11-26', '2026-11-26'), '');
});
test('formats Vietnamese dates/currency and handles empty chart scales', () => {
  assert.equal(formatDate('2026-11-26'), '26/11/2026');
  assert.ok(money(128450000).includes('128.450.000'));
  assert.ok(money(.33).includes('0,33'));
  assert.equal(money(-0), money(0));
  assert.equal(money(-.001), money(0));
  assert.ok(money(-1000).startsWith('-1.000'));
  assert.equal(niceCeiling(0), 1); assert.equal(niceCeiling(128450000), 200000000);
  assert.equal(smoothLine([]), ''); assert.equal(smoothLine([{x:1,y:2}]), 'M 1 2');
  assert.ok(smoothLine([{x:0,y:2},{x:10,y:4}]).includes('C 5 2 5 4 10 4'));
});
test('malformed dashboard payloads produce a readable error, not fake zero metrics', () => {
  assert.throws(() => decodeDashboard(null), /không hợp lệ/);
  assert.throws(() => decodeDashboard({ from: '2026-11-26', to: '2026-11-26' }), /không hợp lệ/);
});

test('overview decodes distinct GMV, platform revenue and unavailable task counts', () => {
  const metric = value => ({ value, changePercent: null });
  const payload = {
    from: '2026-11-20', to: '2026-11-26',
    ...Object.fromEntries(['revenue','orders','cancellationRate','newUsers','activeStores','activeProducts','totalUsers','totalStores','totalProducts','gmv','platformRevenue'].map(key => [key, metric(0)])),
    gmv: metric(200000), platformRevenue: metric(12000),
    daily: [], statuses: [], recentOrders: [], topProducts: [],
    tradingDaily: [{ date: '2026-11-20', gmv: 200000, platformRevenue: 12000 }],
    storeStatuses: [{ key: 'active', label: 'Đang hoạt động', count: 1 }],
    tasks: [{ key: 'products', count: null }, { key: 'support', count: 3 }],
  };
  const result = decodeDashboard(payload);
  assert.equal(result.platformRevenue.value, 12000);
  assert.equal(result.gmv.value, 200000);
  assert.equal(result.tasks[0].count, null);
  assert.throws(() => decodeDashboard({ ...payload, tasks: [{ key: 'support', count: -1 }] }));
  assert.throws(() => decodeDashboard({ ...payload, tradingDaily: [{ date: '2026-11-20', gmv: 10, platformRevenue: null }] }));
});
