import { test } from 'node:test';
import assert from 'node:assert/strict';
import { voucherQuery, initialVoucherFilters, usagePercent, parseVoucherTime, voucherTimeInput, validatePlatformVoucher, newVoucherDraft, readVoucherPage } from '../src/features/vouchers.ts';

test('voucher query separates scopes and sends Vietnam date overlap filters', () => {
  const q = new URLSearchParams(voucherQuery({ ...initialVoucherFilters, scope: 'SHOP', search: 'shop & sale' }, { from: '2026-11-01', to: '2026-11-28' }));
  assert.equal(q.get('scope'), 'SHOP'); assert.equal(q.get('search'), 'shop & sale');
  assert.equal(q.get('from'), '2026-11-01T00:00:00+07:00'); assert.equal(q.get('to'), '2026-11-28T23:59:59.999+07:00');
  assert.equal(new URLSearchParams(voucherQuery(initialVoucherFilters, null)).has('from'), false);
});
test('usage progress handles unlimited and overused vouchers', () => {
  assert.equal(usagePercent(25, 100), 25); assert.equal(usagePercent(150, 100), 100); assert.equal(usagePercent(0, null), null);
});
test('voucher date parsing rejects rollover and uses Vietnam timezone', () => {
  assert.equal(parseVoucherTime('01/12/2026 08:30'), Date.parse('2026-12-01T01:30:00Z'));
  assert.ok(Number.isNaN(parseVoucherTime('31/02/2026 08:30')));
  assert.equal(voucherTimeInput('2026-12-01T01:30:00Z'), '01/12/2026 08:30');
});
test('platform creation validates business bounds and never sends a shop scope', () => {
  const now = Date.parse('2026-11-28T00:00:00Z');
  const draft = { ...newVoucherDraft(now), code: 'BCA10', description: 'Ưu đãi cuối năm', discountType: 'PERCENT', discountValue: '10', maxDiscount: '100000', usageLimit: '100', perUserLimit: '1' };
  const result = validatePlatformVoucher(draft, now);
  assert.equal(result.error, ''); assert.equal(result.input.storeId, null); assert.deepEqual(result.input.targets, []);
  for (const patch of [{ discountValue: '101' }, { usageLimit: '1.5' }, { perUserLimit: '101' }, { minOrderAmount: '-1' }, { expiresAt: draft.startsAt }, { code: 'bad code' }]) assert.ok(validatePlatformVoucher({ ...draft, ...patch }, now).error);
  assert.equal(validatePlatformVoucher({ ...draft, discountType: 'FIXED', discountValue: '20000', maxDiscount: '90000' }, now).input.maxDiscount, null);
});
test('voucher list response rejects malformed scope/statistics', () => {
  const valid = { vouchers: { items: [], page: 1, pageSize: 10, totalItems: 0 }, statistics: { active: 0, upcoming: 0, used: 0 } };
  assert.equal(readVoucherPage(valid).vouchers.items.length, 0);
  for (const patch of [{ statistics: { active: -1, upcoming: 0, used: 0 } }, { vouchers: { ...valid.vouchers, items: [{}] } }]) assert.throws(() => readVoucherPage({ ...valid, ...patch }));
});
