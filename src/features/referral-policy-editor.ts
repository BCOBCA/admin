import type { ReferralConfiguration, RewardInput } from './referral-program';
export type PolicyKind = 'MONTHLY_TOP' | 'ANNUAL_RANK';
export const policyRewards = (row: { rewards?: RewardInput[]; reward?: RewardInput | null }) => row.rewards ?? (row.reward ? [row.reward] : []);
export function policyPeriodKey(value: string, kind: PolicyKind) {
  const parts = new Intl.DateTimeFormat('en-US',{ timeZone: 'Asia/Ho_Chi_Minh',year: 'numeric',month: '2-digit' }).formatToParts(new Date(value));
  const year = parts.find(part => part.type === 'year')!.value;
  return kind === 'ANNUAL_RANK' ? year : `${year}-${parts.find(part => part.type === 'month')!.value}`;
}
export function nextPolicyPeriod(value: string, kind: PolicyKind) {
  const [year,month] = policyPeriodKey(value,'MONTHLY_TOP').split('-').map(Number);
  if (kind === 'ANNUAL_RANK') return String(year+1);
  return month === 12 ? `${year+1}-01` : `${year}-${String(month+1).padStart(2,'0')}`;
}
export function policyEffectiveFrom(key: string, kind: PolicyKind) {
  if (!(kind === 'MONTHLY_TOP' ? /^[2-9]\d{3}-(0[1-9]|1[0-2])$/ : /^[2-9]\d{3}$/).test(key)) throw new Error(kind === 'MONTHLY_TOP' ? 'Nhập tháng theo YYYY-MM.' : 'Nhập năm theo YYYY.');
  return `${key}${kind === 'ANNUAL_RANK' ? '-01' : ''}-01T00:00:00+07:00`;
}
export function policyBudget(configuration: ReferralConfiguration, kind: PolicyKind): number | null {
  const rows = kind === 'MONTHLY_TOP' ? configuration.topRewards.map(row => ({ rewards: policyRewards(row), count: row.toPosition-row.fromPosition+1 })) : configuration.ranks.map(row => ({ rewards: policyRewards(row), count: 1 }));
  if (rows.some(row => row.rewards.some(reward => typeof reward.value !== 'number' || !Number.isFinite(reward.value)))) return null;
  return rows.reduce((sum,row) => sum+row.count*row.rewards.reduce((total,reward) => total+reward.quantity*reward.value!,0),0);
}
export function validatePolicyConfiguration(value: ReferralConfiguration, kind: PolicyKind, publish = false) {
  if (!Number.isFinite(value.minOrderAmount) || value.minOrderAmount < 0) return 'Giá trị đơn tối thiểu không hợp lệ.';
  const rows = kind === 'MONTHLY_TOP' ? [...value.topRewards].sort((a,b) => a.fromPosition-b.fromPosition) : [...value.ranks].sort((a,b) => a.rank-b.rank);
  if (kind === 'MONTHLY_TOP') {
    if (value.ranks.length) return 'Chính sách tháng không cấu hình Rank.';
    const ranges = [...value.topRewards].sort((a,b) => a.fromPosition-b.fromPosition);
    for (let i=0;i<ranges.length;i++) {
      const row = ranges[i];
      if (!row.name.trim() || !Number.isInteger(row.fromPosition) || !Number.isInteger(row.toPosition) || row.fromPosition < 1 || row.toPosition > 50 || row.toPosition < row.fromPosition) return 'Khoảng vị trí Top phải nằm trong 1–50.';
      if (i && row.fromPosition <= ranges[i-1].toPosition) return 'Các khoảng Top không được chồng lấn.';
      if (!Number.isInteger(row.minSuccessfulReferrals) || row.minSuccessfulReferrals < 1) return 'Cần tối thiểu 1 lượt hợp lệ.';
    }
    if (publish && (!ranges.length || ranges[0].fromPosition !== 1 || ranges.at(-1)!.toPosition !== 50 || ranges.some((row,i) => i > 0 && row.fromPosition !== ranges[i-1].toPosition+1))) return 'Cần cấu hình đủ vị trí 1 đến 50 trước khi công bố.';
  } else {
    if (value.topRewards.length || value.ranks.length !== 5) return 'Cần đúng 5 Rank và không cấu hình Top tháng.';
    const ranks = [...value.ranks].sort((a,b) => a.rank-b.rank);
    if (ranks.some((row,i) => row.rank !== i+1 || !row.name.trim() || !Number.isInteger(row.minSuccessfulReferrals) || row.minSuccessfulReferrals <= (i ? ranks[i-1].minSuccessfulReferrals : 0))) return 'Ngưỡng 5 Rank phải lớn hơn 0 và tăng dần.';
  }
  for (const row of rows) {
    const rewards = policyRewards(row);
    if (!rewards.length) return 'Mỗi nhóm thưởng cần một bộ voucher.';
    if (rewards.some(reward => !reward.isInline && !reward.voucherId || !Number.isInteger(reward.quantity) || reward.quantity < 1 || !Number.isInteger(reward.validDays) || reward.validDays < 1)) return 'Voucher cần số lượng và hạn dùng là số nguyên dương.';
  }
  return '';
}
