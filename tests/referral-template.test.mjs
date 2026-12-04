import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rewardTemplateRequest } from '../src/features/referral-reward-templates.ts';
const form = () => ({ code: ' reward20 ',name: 'Voucher riêng',discountType: 'FIXED',discountValue: '20000',maxDiscount: '',minOrderAmount: '100000',minLevel: '1',targets: [],scope: 'ALL',updatedAt: null });
test('private template request preserves real money and concurrency metadata', () => {
  const value = form(); value.updatedAt = '2027-01-01T00:00:00Z';
  const result = rewardTemplateRequest(value,true); assert.equal(result.code,'REWARD20'); assert.equal(result.discountValue,20000); assert.equal(result.minOrderAmount,100000); assert.equal(result.expectedUpdatedAt,value.updatedAt); assert.deepEqual(result.targets,[]);
});
test('template editor requires a cap for percent discounts and targets for restricted scope', () => {
  const value = form(); value.discountType = 'PERCENT'; value.discountValue = '10'; assert.throws(() => rewardTemplateRequest(value,false),/tối đa/);
  value.maxDiscount = '50000'; value.scope = 'PRODUCT'; assert.throws(() => rewardTemplateRequest(value,false),/phạm vi/);
  value.targets = [{ productId: 'real-product' }]; assert.deepEqual(rewardTemplateRequest(value,false).targets,value.targets);
  assert.throws(() => rewardTemplateRequest(value,true),/tải lại/);
});
