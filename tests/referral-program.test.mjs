import { test } from 'node:test';
import assert from 'node:assert/strict';
import { referralBundleSummary, referralPeriodTitle, referralPeriodRequest, validateReferralPublication, validateReferralConfiguration } from '../src/features/referral-program.ts';

const config = () => ({ expectedRevision: 1, budget: 1000000, maximumParticipants: 100, minOrderAmount: 0, ranks: [0,10,30,60,100].map((minimum,index) => ({ rank: index+1, name: String(index), minSuccessfulReferrals: minimum, icon: 'award', color: '#AA0000', reward: null })), topRewards: [] });
test('Top ranges cannot share a position and require at least one successful referral', () => {
  const value = config();
  const reward = { voucherId: 'voucher', quantity: 1, validDays: 30, minSuccessfulReferrals: 1 };
  value.topRewards = [{ name: 'Top', fromPosition: 1, toPosition: 3, minSuccessfulReferrals: 1, reward }, { name: 'Next', fromPosition: 3, toPosition: 5, minSuccessfulReferrals: 1, reward }];
  assert.match(validateReferralConfiguration(value), /chồng lấn/);
  value.topRewards[1].fromPosition = 4;
  assert.equal(validateReferralConfiguration(value), '');
  value.topRewards[0].minSuccessfulReferrals = 0;
  assert.match(validateReferralConfiguration(value), /tối thiểu 1/);
});
test('monthly Top accepts no ranks or participant cap, rejects positions outside 50 and needs complete coverage to publish', () => {
  const value = { ...config(),ranks: [],maximumParticipants: 0,topRewards: [{ name: 'Nhóm quà',fromPosition: 1,toPosition: 49,minSuccessfulReferrals: 1,reward: { voucherId: 'v',quantity: 1,validDays: 30,minSuccessfulReferrals: 1 } }] };
  assert.equal(validateReferralConfiguration(value,'MONTHLY_TOP'), '');
  assert.match(validateReferralPublication(value,'MONTHLY_TOP'), /1.*50/);
  value.topRewards[0].toPosition = 50; assert.equal(validateReferralPublication(value,'MONTHLY_TOP'), '');
  value.topRewards[0].toPosition = 51; assert.match(validateReferralConfiguration(value,'MONTHLY_TOP'), /50/);
});
test('annual rank configuration keeps five ranks and prohibits Top rewards', () => {
  const value = { ...config(),maximumParticipants: 0,ranks: [10,50,150,300,600].map((minimum,index) => ({ rank: index+1,name: String(index),minSuccessfulReferrals: minimum,icon: 'medal',color: '#AA0000',reward: null,rewards: [{ voucherId: 'voucher',quantity: 1,validDays: 180,minSuccessfulReferrals: minimum }] })) }; assert.equal(validateReferralConfiguration(value,'ANNUAL_RANK'), '');
  value.topRewards = [{ name: 'Top',fromPosition: 1,toPosition: 1,minSuccessfulReferrals: 1,reward: { voucherId: 'v',quantity: 1,validDays: 30,minSuccessfulReferrals: 1 } }];
  assert.match(validateReferralConfiguration(value,'ANNUAL_RANK'), /Top/);
});
test('annual eligibility has no admission cap, requires a positive first threshold and five nonempty voucher bundles', () => {
  const value = { ...config(),maximumParticipants: 0,ranks: [10,50,150,300,600].map((minimum,index) => ({ rank: index+1,name: String(index),minSuccessfulReferrals: minimum,icon: 'medal',color: '#AA0000',reward: null,rewards: [{ voucherId: 'voucher',quantity: 2,validDays: 180,minSuccessfulReferrals: minimum }] })) };
  assert.equal(validateReferralConfiguration(value,'ANNUAL_RANK'), '');
  value.ranks[0].minSuccessfulReferrals = 0; assert.match(validateReferralConfiguration(value,'ANNUAL_RANK'), /lớn hơn 0/);
  value.ranks[0].minSuccessfulReferrals = 10; value.ranks[2].rewards = []; assert.match(validateReferralConfiguration(value,'ANNUAL_RANK'), /bộ voucher/);
});
test('monthly rewards have exactly one voucher and bundle preview counts independent voucher units', () => {
  const value = { ...config(),ranks: [],maximumParticipants: 0,topRewards: [{ name: 'Top',fromPosition: 1,toPosition: 50,minSuccessfulReferrals: 3,reward: { voucherId: 'voucher',quantity: 2,validDays: 30,minSuccessfulReferrals: 3 } }] };
  assert.match(validateReferralConfiguration(value,'MONTHLY_TOP'), /đúng 1 voucher/);
  assert.deepEqual(referralBundleSummary([{ voucherId: 'a',quantity: 2,validDays: 180,minSuccessfulReferrals: 10,value: 20000 },{ voucherId: 'b',quantity: 2,validDays: 180,minSuccessfulReferrals: 10,value: 30000 }]), { quantity: 4,totalValue: 100000 });
  assert.equal(referralBundleSummary([{ voucherId: 'unknown',quantity: 1,validDays: 180,minSuccessfulReferrals: 10 }]).totalValue,null);
});
test('period creation and titles distinguish a calendar year from a monthly Top period', () => {
  assert.deepEqual(referralPeriodRequest('2027','ANNUAL_RANK'), { month: '2027',periodType: 'ANNUAL_RANK' });
  assert.deepEqual(referralPeriodRequest('2027-01','MONTHLY_TOP'), { month: '2027-01',periodType: 'MONTHLY_TOP' });
  assert.throws(() => referralPeriodRequest('2027-01','ANNUAL_RANK'));
  assert.match(referralPeriodTitle({ month: '2027',periodType: 'ANNUAL_RANK' }), /Hạng năm 2027/);
  assert.match(referralPeriodTitle({ month: '2027-01',periodType: 'MONTHLY_TOP' }), /Top 50/);
});
test('referral settings reject descending thresholds, invalid voucher quantities and missing guarantees', () => {
  const value = config(); value.ranks[2].minSuccessfulReferrals = 10;
  assert.match(validateReferralConfiguration(value), /tăng dần/);
  value.ranks[2].minSuccessfulReferrals = 30;
  value.ranks[1].reward = { voucherId: 'voucher', quantity: 0, validDays: 30, minSuccessfulReferrals: 1 };
  assert.match(validateReferralConfiguration(value), /số lượng/);
  value.ranks[1].reward.quantity = 1; value.maximumParticipants = 0;
  assert.match(validateReferralConfiguration(value), /người tham gia/);
});
