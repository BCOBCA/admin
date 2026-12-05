import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inlineReward } from '../src/features/referral-inline-reward.ts';
const form = { name: 'Thưởng Top 1',discountType: 'FIXED',amount: '500000',maximum: '',minimum: '0',quantity: '2',days: '30',minLevel: '1' };
test('inline reward only produces policy JSON and derives the bounded reward value', () => {
  const reward = inlineReward(form,1);
  assert.equal(reward.isInline,true); assert.equal(reward.voucherId,'00000000-0000-0000-0000-000000000000');
  assert.equal(reward.value,500000); assert.equal(reward.quantity,2);
  assert.equal(inlineReward({ ...form,discountType: 'PERCENT',amount: '10',maximum: '200000' },50).value,200000);
});
test('inline reward rejects unbounded percentages and invalid money or issuance quantities', () => {
  for (const change of [{ amount: 'NaN' },{ amount: '-1' },{ minimum: '-1' },{ quantity: '0' },{ quantity: '101' },{ days: '366' },{ name: ' ' },{ discountType: 'PERCENT',amount: '101',maximum: '20000' },{ discountType: 'PERCENT',amount: '10',maximum: '0' }]) assert.throws(() => inlineReward({ ...form,...change },1));
});
