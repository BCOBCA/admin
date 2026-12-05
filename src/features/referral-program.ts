export type ProgramPage<T> = { items: T[]; page: number; pageSize: number; totalItems: number; totalPages: number };
export type ReferralPeriodType = 'LEGACY_MONTHLY' | 'MONTHLY_TOP' | 'ANNUAL_RANK';
export type RewardInput = { voucherId: string; quantity: number; validDays: number; minSuccessfulReferrals: number; name?: string | null; value?: number; minOrderAmount?: number; discountType?: 'FIXED' | 'PERCENT' | 'SHIPPING'; discountValue?: number; maxDiscount?: number | null; minLevel?: number; isInline?: boolean; definitionId?: string | null };
export type Reward = RewardInput & { name: string; value: number };
export type ReferralRank = { rank: number; name: string; icon: string; color: string; minSuccessfulReferrals: number; reward: RewardInput | null; rewards?: RewardInput[] };
export type TopReward = { name: string; fromPosition: number; toPosition: number; minSuccessfulReferrals: number; reward: RewardInput; rewards?: RewardInput[] };
export type ReferralConfiguration = { expectedRevision: number; minOrderAmount: number; budget: number; maximumParticipants: number; ranks: ReferralRank[]; topRewards: TopReward[] };
export type ReferralStats = { [key: string]: number | { rank: number; name: string; count: number }[] | undefined; rankCounts?: { rank: number; name: string; count: number }[] };
export type ReferralPeriod = { id: string; month: string; periodType?: ReferralPeriodType; leaderboardLimit?: number | null; parentAnnualId?: string | null; status: string; revision: number; startsAt: string; endsAt: string; minOrderAmount: number; budget: number; maximumParticipants: number; ranks: ReferralRank[]; topRewards: TopReward[]; publishedAt?: string; stats?: ReferralStats };
export type ReferralGrant = { id: string; userId: string; displayName: string; month: string; periodType?: ReferralPeriodType; type: string; rewards?: RewardInput[]; totalValue?: number; issuedAt?: string | null; status: string; name: string; value: number; quantity: number; expiresAt: string | null; voucherId: string; error?: string; rank?: number | null; position?: number | null; successfulReferrals?: number | null; vouchers?: { id: string; code: string; status: string; expiresAt: string; usedAt: string | null; value: number; discountType: string; discountValue: number; maxDiscount: number | null; minOrderAmount: number }[] };
export type ReferralResult = { userId: string; displayName: string; position: number | null; successfulReferrals: number; rankName: string; rankReward?: Reward; rankRewards?: Reward[]; totalRewardValue?: number; topReward?: Reward };

export function readProgramPage<T>(value: unknown): ProgramPage<T> {
  const data = value as ProgramPage<T> | null;
  if (!data || !Array.isArray(data.items) || !Number.isInteger(data.page) || !Number.isInteger(data.pageSize)) throw new Error('Dữ liệu danh sách không hợp lệ.');
  return data;
}
export function readReferralPeriod(value: unknown): ReferralPeriod {
  const data = value as ReferralPeriod | null;
  if (!data || typeof data.id !== 'string' || typeof data.status !== 'string' || !Array.isArray(data.ranks) || !Array.isArray(data.topRewards)) throw new Error('Cấu hình chương trình không hợp lệ.');
  return data;
}
export function validateReferralConfiguration(value: ReferralConfiguration, periodType: ReferralPeriodType = 'LEGACY_MONTHLY'): string {
  if (!Number.isFinite(value.minOrderAmount) || value.minOrderAmount < 0 || !Number.isFinite(value.budget) || value.budget < 0) return 'Giá trị đơn hàng và ngân sách phải hợp lệ.';
  if (!Number.isInteger(value.maximumParticipants) || (periodType === 'LEGACY_MONTHLY' ? value.maximumParticipants <= 0 : value.maximumParticipants !== 0)) return periodType === 'LEGACY_MONTHLY' ? 'Cần giới hạn người tham gia để bảo đảm ngân sách thưởng.' : 'Chương trình mới không giới hạn số người tham gia.';
  if (periodType === 'MONTHLY_TOP' ? value.ranks.length !== 0 : value.ranks.length !== 5) return periodType === 'MONTHLY_TOP' ? 'Kỳ Top tháng không cấu hình thưởng hạng.' : 'Cần cấu hình đủ 5 hạng.';
  if (periodType === 'ANNUAL_RANK' && value.topRewards.length) return 'Kỳ hạng năm không cấu hình thưởng Top.';
  const ranks = [...value.ranks].sort((a,b) => a.rank-b.rank);
  if (ranks.some((r,index) => r.rank !== index+1 || !r.name.trim() || !Number.isInteger(r.minSuccessfulReferrals) || (index === 0 ? periodType === 'ANNUAL_RANK' ? r.minSuccessfulReferrals <= 0 : r.minSuccessfulReferrals !== 0 : r.minSuccessfulReferrals <= ranks[index-1].minSuccessfulReferrals))) return periodType === 'ANNUAL_RANK' ? 'Mốc hạng năm đầu tiên phải lớn hơn 0, các mốc tăng dần.' : 'Mốc hạng phải bắt đầu từ 0 và tăng dần.';
  if (periodType === 'ANNUAL_RANK' && ranks.some(rank => rank.reward != null || !rank.rewards?.length)) return 'Mỗi hạng năm cần một bộ voucher; dùng danh sách voucher trong bộ quà.';
  const ranges = [...value.topRewards].sort((a,b) => a.fromPosition-b.fromPosition);
  for (let index=0;index<ranges.length;index++) {
    const range = ranges[index];
    if (!range.name.trim() || !Number.isInteger(range.fromPosition) || !Number.isInteger(range.toPosition) || range.fromPosition < 1 || range.toPosition < range.fromPosition) return 'Khoảng vị trí thưởng Top không hợp lệ.';
    if (periodType === 'MONTHLY_TOP' && range.toPosition > 50) return 'Khoảng thưởng Top tháng chỉ từ vị trí 1 đến 50.';
    if (periodType === 'MONTHLY_TOP' && range.reward.quantity !== 1) return 'Mỗi người nhận đúng 1 voucher Top tháng.';
    if (index && range.fromPosition <= ranges[index-1].toPosition) return 'Các khoảng thưởng Top không được chồng lấn.';
    if (!Number.isInteger(range.minSuccessfulReferrals) || range.minSuccessfulReferrals < 1) return 'Thưởng Top cần tối thiểu 1 lượt giới thiệu thành công.';
  }
  for (const reward of [...ranks.flatMap(r => periodType === 'ANNUAL_RANK' ? r.rewards ?? [] : [r.reward]), ...ranges.map(r => r.reward)]) {
    if (reward && (!reward.voucherId || !Number.isInteger(reward.quantity) || reward.quantity < 1 || !Number.isInteger(reward.validDays) || reward.validDays < 1 || !Number.isInteger(reward.minSuccessfulReferrals) || reward.minSuccessfulReferrals < 1)) return 'Voucher cần số lượng, hạn dùng và điều kiện nhận thưởng hợp lệ.';
  }
  return '';
}
export function referralBundleSummary(rewards: RewardInput[]) {
  return { quantity: rewards.reduce((sum,reward) => sum+reward.quantity,0),totalValue: rewards.every(reward => typeof reward.value === 'number' && Number.isFinite(reward.value)) ? rewards.reduce((sum,reward) => sum+reward.quantity*reward.value!,0) : null };
}

export function validateReferralPublication(value: ReferralConfiguration, periodType: ReferralPeriodType): string {
  const invalid = validateReferralConfiguration(value,periodType); if (invalid) return invalid;
  if (periodType === 'MONTHLY_TOP') {
    let next = 1;
    for (const reward of [...value.topRewards].sort((a,b) => a.fromPosition-b.fromPosition)) { if (reward.fromPosition !== next) return 'Cấu hình phần thưởng phải phủ đủ vị trí 1 đến 50 trước khi công bố.'; next = reward.toPosition+1; }
    if (next !== 51) return 'Cấu hình phần thưởng phải phủ đủ vị trí 1 đến 50 trước khi công bố.';
  }
  return '';
}
export function referralPeriodRequest(key: string, periodType: 'MONTHLY_TOP' | 'ANNUAL_RANK') {
  if (!(periodType === 'ANNUAL_RANK' ? /^(?:[2-9]\d{3})$/ : /^(?:[2-9]\d{3})-(?:0[1-9]|1[0-2])$/).test(key)) throw new Error(periodType === 'ANNUAL_RANK' ? 'Nhập năm theo định dạng YYYY.' : 'Nhập tháng theo định dạng YYYY-MM.');
  return { month: key,periodType };
}
export function referralPeriodTitle(period: Pick<ReferralPeriod,'month' | 'periodType'>) {
  return period.periodType === 'ANNUAL_RANK' ? `Hạng năm ${period.month}` : period.periodType === 'MONTHLY_TOP' ? `Top 50 tháng ${period.month}` : `Kỳ tháng ${period.month} (chính sách cũ)`;
}

export const programStatus: Record<string,string> = { DRAFT: 'Bản nháp', PUBLISHED: 'Đã công bố', CLOSING: 'Đang chốt', CLOSED: 'Đã chốt', PENDING: 'Chờ cấp', ISSUING: 'Đang cấp', ISSUED: 'Đã cấp', FAILED: 'Cấp thất bại', REVOKED: 'Đã thu hồi', REVIEW_REQUIRED: 'Cần kiểm tra điều chỉnh', ACTIVE: 'Đang diễn ra', UPCOMING: 'Sắp diễn ra', SCHEDULED: 'Sắp diễn ra', PAUSED: 'Tạm dừng', EXHAUSTED: 'Hết ngân sách', ENDED: 'Đã kết thúc', RANK: 'Thưởng hạng', LEADERBOARD: 'Thưởng Top', ANNUAL_RANK: 'Thưởng hạng cuối năm', MONTHLY_TOP: 'Thưởng Top tháng' };
export const programMoney = (value: number) => `${value.toLocaleString('vi-VN')}đ`;
