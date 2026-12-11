import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCarrierAttempt, readCarrierAttempt, readCarrierPeriod, readCarrierRows, submitCarrierAttempt, carrierAmount, settlementRange, readCarrierMonthly, buildCarrierClosing, carrierRecordingHint } from '../src/features/carrier-reconciliation.ts';

test('recording explains why unclosed COD cannot be received even when total debt is positive',()=>{
  const data={closedMonth:null,nextCloseMonth:'2026-11-01',closedCod:0,closedFees:0,pendingCod:150000,currentCod:200000,pendingFees:0,currentFees:0};
  assert.match(carrierRecordingHint(data,'cod'),/Chốt tháng 11\/2026/);
  assert.match(carrierRecordingHint({...data,nextCloseMonth:null,pendingCod:0},'cod'),/tháng sau/);
  assert.match(carrierRecordingHint({...data,closedMonth:'2026-10-01'},'cod'),/chưa chốt/);
  assert.equal(carrierRecordingHint({...data,closedMonth:'2026-11-01',nextCloseMonth:null,closedCod:50000},'cod'),null);
});

test('zero COD and payable shipping are explained independently without unlocking payment rules',()=>{
  const data={closedMonth:null,nextCloseMonth:'2026-11-01',closedCod:0,closedFees:0,pendingCod:0,currentCod:0,pendingFees:0,currentFees:0};
  assert.match(carrierRecordingHint(data,'cod'),/Không có công nợ COD/);
  assert.equal(carrierRecordingHint({...data,closedMonth:'2026-11-01',closedFees:30000},'fee'),null);
  assert.match(carrierRecordingHint({...data,closedMonth:'2026-11-01',closedFees:-10000},'fee'),/Không còn phí ship/);
  assert.equal(carrierRecordingHint(undefined,'cod'),null);
});

const id = '12345678-1234-4123-8123-123456789abc';
const draft = (extra = {}) => ({ kind: 'cod', from: '2026-11-01', to: '2026-11-30', amount: '50000', at: '2026-12-10T10:00', bankReference: 'BANK-123', note: 'Nhận COD kỳ tháng 11', verified: true, ...extra });
const now = new Date('2026-12-10T04:00:00Z');
const proof = { fileName: 'receipt.png', contentType: 'image/png', content: 'iVBORw0KGgoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' };
const storage = () => { const values = new Map(); return { setItem: (key, value) => values.set(key, value), getItem: key => values.get(key) ?? null, removeItem: key => values.delete(key) }; };

test('defaults settlement to the previous calendar month across year boundaries', () => {
  assert.deepEqual(settlementRange(new Date('2026-01-10T00:00:00Z')), { from: '2025-12-01', to: '2025-12-31' });
});
test('only ended full months can be closed or used for new aggregate bank records', () => {
  assert.deepEqual(buildCarrierClosing('2026-11-01', '2026-10-01', 140000, 35000, now), { month: '2026-11-01', expectedClosedMonth: '2026-10-01', expectedCodBalance: 140000, expectedFeeBalance: 35000 });
  for (const month of ['2026-12-01', '2026-11-02', '2026-02-30']) assert.throws(() => buildCarrierClosing(month, null, 140000, 35000, now));
  for (const extra of [{ from: '2026-11-02' }, { to: '2026-11-29' }, { at: '2026-11-30T23:59' }, { from: '2026-12-01', to: '2026-12-10' }]) assert.throws(() => buildCarrierAttempt(id, draft(extra), now));
});
test('monthly decoder preserves debt plus current plus pending totals and rejects missing balances', () => {
  const value = { currentMonth: '2026-12-01', closedMonth: '2026-11-01', nextCloseMonth: null, snapshotCod: 140000, snapshotFees: 35000, settledCod: 100000, settledFees: 0, closedCod: 40000, closedFees: 35000, pendingCod: 0, pendingFees: 0, currentCod: 100000, currentFees: 20000, totalCod: 140000, totalFees: 55000, nextSnapshotCod: 140000, nextSnapshotFees: 35000, carryCod: 40000, carryFees: 10000, closings: [{ month: '2026-11-01', codBalance: 140000, feeBalance: 35000, closedAt: '2026-12-01T01:00:00Z' }] };
  assert.deepEqual(readCarrierMonthly(value), value);
  assert.throws(() => readCarrierMonthly({ ...value, totalCod: 240000 }));
  assert.throws(() => readCarrierMonthly({ ...value, currentFees: undefined }));
});
test('records a prior period total in the next month without shipment allocations', () => {
  const attempt = buildCarrierAttempt(id, draft(), now);
  assert.equal(attempt.mode, 'period');
  assert.equal(attempt.body.receivedAt, '2026-12-10T03:00:00.000Z');
  assert.equal(attempt.body.from, '2026-11-01');
  assert.equal(attempt.body.amount, 50000);
  assert.ok(!Object.hasOwn(attempt.body, 'allocations'));
});
test('rejects invalid, fractional, unsafe and zero amounts', () => {
  for (const value of ['0', '-1', '1.2', '1e3', '9007199254740992', '']) assert.throws(() => carrierAmount(value));
});
test('requires verified actual cash, a bank reference and a reason', () => {
  for (const extra of [{ verified: false }, { bankReference: '' }, { note: '' }]) assert.throws(() => buildCarrierAttempt(id, draft(extra), now));
});
test('rejects impossible dates, future transactions and a bank date before the period ends', () => {
  for (const extra of [{ from: '2026-02-30' }, { to: '2026-12-11' }, { at: '2026-12-11T10:00' }, { at: '2026-11-29T10:00' }]) assert.throws(() => buildCarrierAttempt(id, draft(extra), now));
});
test('fee payments contain proof and total amount without charge allocations', () => {
  assert.throws(() => buildCarrierAttempt(id, draft({ kind: 'fee' }), now));
  const attempt = buildCarrierAttempt(id, draft({ kind: 'fee', evidence: proof }), now);
  assert.equal(attempt.body.paidAt, '2026-12-10T03:00:00.000Z');
  assert.equal(attempt.body.bankPaymentVerified, true);
  assert.ok(!Object.hasOwn(attempt.body, 'allocations'));
});
test('decoders reject malformed balances, history and pending records', () => {
  assert.throws(() => readCarrierPeriod({ closingCod: NaN }));
  assert.throws(() => readCarrierRows({ items: [{ amount: Infinity }], page: 1, pageSize: 10, totalItems: 1 }));
  const attempt = buildCarrierAttempt(id, draft(), now);
  assert.throws(() => readCarrierAttempt({ ...attempt, body: { ...attempt.body, bankCreditVerified: false } }));
});
test('persists before POST and retries the exact period command after lost response', async () => {
  const attempt = buildCarrierAttempt(id, draft(), now), saved = storage(), bodies = [];
  let fail = true;
  const post = async (path, body) => { assert.ok(saved.getItem('pending')); assert.ok(path.endsWith('carrier-period-receipts')); bodies.push(JSON.stringify(body)); if (fail) throw new Error('timeout'); return { id }; };
  await assert.rejects(() => submitCarrierAttempt(attempt, post, saved, 'pending'));
  fail = false;
  await submitCarrierAttempt(JSON.parse(saved.getItem('pending')), post, saved, 'pending');
  assert.equal(bodies[0], bodies[1]); assert.equal(saved.getItem('pending'), null);
});
test('fee commands use the period fee endpoint', async () => {
  await submitCarrierAttempt(buildCarrierAttempt(id, draft({ kind: 'fee', evidence: proof }), now), async (path) => { assert.ok(path.endsWith('carrier-period-fee-payments')); return { id }; }, storage(), 'pending');
});
test('a previously pending shipment command retains its original endpoint and identity', async () => {
  const legacy = { kind: 'cod', body: { ...buildCarrierAttempt(id, draft(), now).body, allocations: [{ shipmentId: id, codAmount: 50000 }] } };
  await submitCarrierAttempt(readCarrierAttempt(legacy), async (path, body) => { assert.ok(path.endsWith('/cod-receipts')); assert.equal(body.id, id); assert.equal(body.allocations.length, 1); return { id }; }, storage(), 'pending');
});
test('quota failure, pending conflict and unknown server result never clear a possibly posted command', async () => {
  const attempt = buildCarrierAttempt(id, draft(), now);
  let calls = 0;
  await assert.rejects(() => submitCarrierAttempt(attempt, async () => { calls++; }, { setItem() { throw new Error('quota'); }, getItem() { return null; }, removeItem() {} }, 'pending')); assert.equal(calls, 0);
  const saved = storage(); saved.setItem('pending', 'another-command');
  await assert.rejects(() => submitCarrierAttempt(attempt, async () => { calls++; }, saved, 'pending')); assert.equal(calls, 0);
  const unknown = storage();
  await assert.rejects(() => submitCarrierAttempt(attempt, async () => ({ id: 'wrong-id' }), unknown, 'pending')); assert.ok(unknown.getItem('pending'));
});
test('rejects disguised, unsupported and oversized proof', () => {
  for (const evidence of [{ fileName: 'receipt.png', contentType: 'image/png', content: btoa('not a PNG, just arbitrary text') }, { fileName: 'receipt.svg', contentType: 'image/svg+xml', content: btoa('<svg></svg>') }, { fileName: 'large.png', contentType: 'image/png', content: 'A'.repeat(6990509) }]) assert.throws(() => buildCarrierAttempt(id, draft({ kind: 'fee', evidence }), now));
});
