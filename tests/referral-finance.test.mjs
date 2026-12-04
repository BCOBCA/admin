import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readReferralFinance, referralFinanceRewardLabel } from '../src/features/referral-finance.ts';

const report=()=>({from:'2026-12-01',to:'2026-12-04',asOf:'2026-12-04T08:00:00Z',totals:{issuedCount:2,issuedFaceValue:50000,usedSubsidy:10000,refundedSubsidy:2000,netExpense:8000,expiredUnusedCount:1,expiredUnusedFaceValue:20000,outstandingCount:0,outstandingFaceValue:0,unallocatedExpense:0,heldUnusedCount:0,heldUnusedFaceValue:0},rows:{items:[],page:1,pageSize:8,totalItems:0,totalPages:0},warnings:[]});
test('report keeps voucher face value separate from consumed subsidy and net cost',()=>{
  const value=readReferralFinance(report());
  assert.equal(value.totals.issuedFaceValue,50000);assert.equal(value.totals.netExpense,8000);
});
test('report rejects malformed money and missing actual-expense fields',()=>{
  const malformed=report();malformed.totals.netExpense=NaN;
  assert.throws(()=>readReferralFinance(malformed));
  const absent=report();delete absent.totals.netExpense;
  assert.throws(()=>readReferralFinance(absent));
});
test('reward labels distinguish annual rank, monthly top and preserved legacy periods',()=>{
  assert.equal(referralFinanceRewardLabel({periodType:'ANNUAL_RANK',rewardType:'ANNUAL_RANK'}),'Thưởng hạng năm');
  assert.equal(referralFinanceRewardLabel({periodType:'MONTHLY_TOP',rewardType:'MONTHLY_TOP'}),'Thưởng Top tháng');
  assert.equal(referralFinanceRewardLabel({periodType:'LEGACY_MONTHLY',rewardType:'RANK'}),'Thưởng hạng theo kỳ cũ');
  assert.equal(referralFinanceRewardLabel({rewardType:'LEADERBOARD'}),'Thưởng Top theo kỳ cũ');
});
