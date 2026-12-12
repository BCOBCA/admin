import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readPlatformWallet, readWalletHistory, validateWalletAmount, walletTypeLabels, estimateVoucherBudget } from '../src/features/platform-wallet.ts';

test('wallet route appears once next to finance in the protected navigation', () => {
  const menu = readFileSync(new URL('../src/navigation/items.ts', import.meta.url), 'utf8');
  assert.equal((menu.match(/href: '\/platform-wallet'/g) ?? []).length, 1);
  assert.ok(menu.indexOf("href: '/platform-wallet'") > menu.indexOf("href: '/finance'"));
});
test('commands accept positive integer VND and reject malformed amounts', () => {
  assert.equal(validateWalletAmount('2000000'), '');
  for (const input of ['', '-1', '1.5', 'NaN', '1e6', '1000000000001']) assert.ok(validateWalletAmount(input));
});
test('estimated voucher exposure is calculated without persisting a voucher field', () => {
  assert.equal(estimateVoucherBudget('FIXED', '20000', '', '100'), 2000000);
  assert.equal(estimateVoucherBudget('PERCENT', '10', '50000', '100'), 5000000);
  assert.equal(estimateVoucherBudget('PERCENT', '10', '', '100'), null);
  assert.equal(estimateVoucherBudget('FIXED', '20000', '', ''), null);
});
test('wallet parser rejects nonfinite balances and broken balance identities', () => {
  const data = { available: 10, held: 5, total: 15, pendingIncome: 0, updatedAt: '2026-12-12T00:00:00Z', bank: { bankName: '', accountNumber: '', accountHolder: '' }, period: { income: 0, cost: 0, net: 0, topups: 0, withdrawals: 0 }, daily: [], holds: [], recent: [], requests: [], notices: [] };
  assert.equal(readPlatformWallet(data).total, 15);
  for (const patch of [{ available: NaN }, { total: 16 }, { requests: [{}] }, { holds: [{}] }, { recent: [{}] }]) assert.throws(() => readPlatformWallet({ ...data, ...patch }));
  assert.throws(() => readWalletHistory({ items: [], page: 0, pageSize: 20, totalItems: 0 }));
  assert.equal(walletTypeLabels.RELEASE, 'Giải phóng');
});
