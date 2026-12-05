import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readAwardPeriods, readAwardPreview, awardApprovalRequest } from '../src/features/referral-awards.ts';
import { referralRewardDisplay } from '../src/features/referral-reward-display.ts';
const preview = () => ({ periodId: 'period',month: '2027-01',periodType: 'MONTHLY_TOP',revision: 4,status: 'CLOSED',grantCount: 2,recipientCount: 2,totalValue: 125000,approvedGrantCount: 0,awaitingApprovalCount: 2,grants: [{ id: 'a',displayName: 'An',status: 'AWAITING_APPROVAL',quantity: 2,value: 50000,totalValue: 100000 },{ id: 'b',displayName: 'Bình',status: 'AWAITING_APPROVAL',quantity: 1,value: 25000,totalValue: 25000 }] });
test('award preview is read-only data and approval uses exactly the reviewed revision/count/value', () => {
  const value = readAwardPreview(preview());
  assert.deepEqual(awardApprovalRequest(value),{ periodId: 'period',expectedRevision: 4,expectedGrantCount: 2,expectedTotalValue: 125000 });
  assert.deepEqual(readAwardPeriods([{ id: 'period',month: '2027-01',periodType: 'MONTHLY_TOP',status: 'CLOSED',revision: 4,policyVersion: 1 }]).map(p => p.id),['period']);
});
test('approval refuses open, empty and fully approved previews and malformed financial data', () => {
  assert.throws(() => awardApprovalRequest({ ...preview(),status: 'PUBLISHED' }));
  assert.throws(() => awardApprovalRequest({ ...preview(),grantCount: 0,awaitingApprovalCount: 0 }));
  assert.throws(() => awardApprovalRequest({ ...preview(),approvedGrantCount: 2,awaitingApprovalCount: 0 }));
  assert.throws(() => readAwardPreview({ ...preview(),totalValue: NaN }));
  assert.throws(() => readAwardPreview({ ...preview(),revision: -1 }));
  assert.throws(() => readAwardPreview({ ...preview(),grants: preview().grants.slice(0,1) }));
  assert.throws(() => readAwardPreview({ ...preview(),totalValue: 100000 }));
});
test('reward display exposes fixed/percentage/shipping values and all configured redemption terms', () => {
  const reward = { voucherId: '',name: 'Quà năm',quantity: 3,validDays: 45,minSuccessfulReferrals: 10,value: 50000,minOrderAmount: 100000,minLevel: 4,discountType: 'PERCENT',discountValue: 15,maxDiscount: 50000,isInline: true };
  const display = referralRewardDisplay(reward);
  assert.equal(display.title,'3 × Quà năm');
  assert.match(display.discount,/15%.*50.000/);
  assert.match(display.terms,/100.000.*45 ngày.*cấp 4/);
  assert.match(referralRewardDisplay({ ...reward,discountType: 'SHIPPING' }).discount,/vận chuyển/);
  assert.match(referralRewardDisplay({ ...reward,discountType: 'FIXED',discountValue: 20000 }).discount,/20.000/);
});
