import { test } from 'node:test';
import assert from 'node:assert/strict';
import { policyEffectiveFrom, policyPeriodKey, nextPolicyPeriod, validatePolicyConfiguration, policyBudget } from '../src/features/referral-policy-editor.ts';
const reward = { voucherId: 'v', quantity: 2, validDays: 30, minSuccessfulReferrals: 1, value: 20000 };
const config = () => ({ expectedRevision: 0, minOrderAmount: 0, budget: 0, maximumParticipants: 0, ranks: [], topRewards: [{ name: 'Top 50', fromPosition: 1, toPosition: 50, minSuccessfulReferrals: 1, reward, rewards: [reward] }] });
test('policy dates start at midnight Vietnam on the selected month or year', () => {
  assert.equal(policyEffectiveFrom('2027-01', 'MONTHLY_TOP'), '2027-01-01T00:00:00+07:00');
  assert.equal(policyEffectiveFrom('2027', 'ANNUAL_RANK'), '2027-01-01T00:00:00+07:00');
  assert.throws(() => policyEffectiveFrom('2027-13', 'MONTHLY_TOP'));
  assert.throws(() => policyEffectiveFrom('2027-02', 'ANNUAL_RANK'));
  assert.equal(policyPeriodKey('2026-12-31T17:00:00Z','MONTHLY_TOP'),'2027-01');
  assert.equal(policyPeriodKey('2026-12-31T17:00:00Z','ANNUAL_RANK'),'2027');
  assert.equal(nextPolicyPeriod('2027-01-31T08:00:00Z','MONTHLY_TOP'),'2027-02');
  assert.equal(nextPolicyPeriod('2026-12-05T08:00:00Z','ANNUAL_RANK'),'2027');
});
test('monthly policy supports bundles and derives the maximum budget from quantities and recipients', () => {
  assert.equal(validatePolicyConfiguration(config(), 'MONTHLY_TOP', true), '');
  assert.equal(policyBudget(config(), 'MONTHLY_TOP'), 2000000);
  const value = config(); value.topRewards[0].rewards.push({ ...reward, value: undefined });
  assert.equal(policyBudget(value, 'MONTHLY_TOP'), null);
});
test('monthly publication requires full coverage and rejects overlaps or invalid bundle units', () => {
  const value = config(); value.topRewards[0].toPosition = 49;
  assert.match(validatePolicyConfiguration(value, 'MONTHLY_TOP', true), /50/);
  value.topRewards.push({ ...value.topRewards[0] });
  assert.match(validatePolicyConfiguration(value, 'MONTHLY_TOP'), /chồng/);
  value.topRewards = [config().topRewards[0]]; value.topRewards[0].rewards = [{ ...reward, quantity: 0 }];
  assert.match(validatePolicyConfiguration(value, 'MONTHLY_TOP'), /số lượng/);
});
test('annual policies require five ascending thresholds and complete reward bundles', () => {
  const value = { ...config(), topRewards: [], ranks: [1, 5, 10, 20, 50].map((minimum, i) => ({ rank: i + 1, name: String(i), minSuccessfulReferrals: minimum, rewards: [reward], reward: null })) };
  assert.equal(validatePolicyConfiguration(value, 'ANNUAL_RANK', true), '');
  value.ranks[2].minSuccessfulReferrals = 5;
  assert.match(validatePolicyConfiguration(value, 'ANNUAL_RANK'), /tăng dần/);
});
