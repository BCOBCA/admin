import type { ProgramPage, ReferralConfiguration, ReferralGrant, ReferralRank, RewardInput } from './referral-program';

export type ReferralPolicy = { id: string; name: string; periodType: 'MONTHLY_TOP' | 'ANNUAL_RANK'; version: number; status: string; effectiveFrom: string; revision: number; configuration: ReferralConfiguration; announcement: string; createdAt: string };
export type ReferralPolicies = { activeMonthly: ReferralPolicy | null; activeAnnual: ReferralPolicy | null; scheduled: ReferralPolicy[]; history: ReferralPolicy[] };
export type ReferralOverview = { year: number; scopeLabel: string; metrics: { key: string; label: string; value: number; changePercent: number | null }[]; months: { month: string | number; total: number; qualified: number }[]; activeMonthly: ReferralPolicy | null; activeAnnual: ReferralPolicy | null; scheduled: ReferralPolicy[]; nextMonthlyClose: string; nextAnnualClose: string; activities: { id: string; type: string; title: string; description: string; createdAt: string }[] };
export type ManagementEntry = { periodType?: string; userId: string; displayName: string; fullName: string; accountCode: string; avatarUrl: string; referralCode: string; position: number | null; totalReferrals: number; successfulReferrals: number; pendingReferrals: number; rank: number; rankName: string; rankIcon: string; rankColor: string; nextRankName: string | null; referralsToNextRank: number; progressPercent: number; rewards: RewardInput[]; totalRewardValue: number; policyVersion: number | null };
export type ManagementGrant = ReferralGrant & { policyVersion?: number | null; approvedAt?: string | null; approvedByAccountId?: string | null };
export type ManagementGrants = ProgramPage<ManagementGrant> & { summary: { eligible: number; issued: number; pending: number; failed: number; totalValue: number } };
export type ReferrerUser = { id: string; accountCode: string; fullName: string; email: string; phone: string; avatarUrl: string; referralCode: string; createdAt: string; status: string | number };
export type ReferrerDetail = { user: ReferrerUser; stats: { total: number; qualified: number; pending: number; invalid: number; monthQualified: number; yearQualified: number }; monthlyPosition: number | null; annualPosition: number | null; rank: number; rankName: string; warnings: string[]; canViewSensitiveEvidence?: boolean };
export type ReferralRelation = { id: string; userId: string; displayName: string; accountCode: string; registeredAt: string; firstOrderCode: string | null; firstOrderStatus: string | null; deviceId: string | null; ipAddress: string | null; eligibilityStatus: string; qualifiedAt: string | null; reason: string };
export type ReferralEvidence = { referral: ReferralRelation; referrer: ReferrerUser; user: ReferrerUser; registration: { deviceId: string | null; ipAddress: string | null; platform: string | null; os: string | null; registeredAt: string; canViewSensitiveEvidence: boolean }; firstOrder: { id: string; code: string; status: string; paymentStatus: string; totalAmount: number; createdAt: string; completedAt: string | null; cancelledAt: string | null; deliveredAt?: string | null; protectionEndsAt?: string | null } | null; timeline: { type: string; title: string; description: string | null; createdAt: string }[]; warnings: string[]; reason: string | null };

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Phản hồi quản lý giới thiệu không hợp lệ.');
  return value as Record<string, unknown>;
}
function array(value: unknown) { if (!Array.isArray(value)) throw new Error('Danh sách giới thiệu không hợp lệ.'); return value; }
function number(value: unknown) { if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error('Số liệu giới thiệu không hợp lệ.'); return value; }
export function readPolicies(value: unknown): ReferralPolicies {
  const data = object(value); array(data.scheduled); array(data.history);
  for (const policy of [data.activeMonthly, data.activeAnnual, ...data.scheduled as unknown[], ...data.history as unknown[]]) {
    if (policy == null) continue; const entry = object(policy);
    if (typeof entry.id !== 'string' || !['MONTHLY_TOP', 'ANNUAL_RANK'].includes(String(entry.periodType)) || typeof entry.status !== 'string') throw new Error('Chính sách giới thiệu không hợp lệ.');
    number(entry.version); object(entry.configuration);
  }
  return data as unknown as ReferralPolicies;
}
export function readOverview(value: unknown): ReferralOverview {
  const data = object(value); number(data.year); array(data.metrics); array(data.months); array(data.activities); array(data.scheduled);
  for (const metric of data.metrics as unknown[]) { const entry = object(metric); number(entry.value); if (entry.changePercent != null && (typeof entry.changePercent !== 'number' || !Number.isFinite(entry.changePercent))) throw new Error('Tỷ lệ thay đổi không hợp lệ.'); }
  if ((data.months as unknown[]).length !== 12) throw new Error('Chưa tải đủ thống kê 12 tháng.');
  for (const month of data.months as unknown[]) { const entry = object(month); number(entry.total); number(entry.qualified); }
  return data as unknown as ReferralOverview;
}
export function readManagementPage<T>(value: unknown): ProgramPage<T> {
  const data = object(value); array(data.items); for (const key of ['page', 'pageSize', 'totalItems', 'totalPages']) number(data[key]);
  if ((data.page as number) < 1 || (data.pageSize as number) < 1 || (data.items as unknown[]).length > (data.pageSize as number)) throw new Error('Phân trang giới thiệu không hợp lệ.');
  return data as unknown as ProgramPage<T>;
}
export const readEntries = (value: unknown) => readManagementPage<ManagementEntry>(value);
export function readProgramRanks(value: unknown): ReferralRank[] { const data = object(value); array(data.ranks); return data.ranks as ReferralRank[]; }
export const readRelations = (value: unknown) => readManagementPage<ReferralRelation>(value);
export const readRewardHistory = (value: unknown) => readManagementPage<ManagementGrant>(value);
export function readManagementGrants(value: unknown): ManagementGrants { const page = readManagementPage<ManagementGrant>(value); const summary = object(object(value).summary); for (const key of ['eligible', 'issued', 'pending', 'failed', 'totalValue']) number(summary[key]); return { ...page, summary } as ManagementGrants; }
export function readReferrer(value: unknown): ReferrerDetail { const data = object(value); object(data.user); object(data.stats); array(data.warnings); return data as unknown as ReferrerDetail; }
export function readEvidence(value: unknown): ReferralEvidence { const data = object(value); object(data.registration); array(data.timeline); array(data.warnings); return data as unknown as ReferralEvidence; }
export function chartMaximum(months: { total: number; qualified: number }[]) { const highest = Math.max(0, ...months.flatMap(month => [month.total, month.qualified])); if (!highest) return 4; const magnitude = 10 ** Math.floor(Math.log10(highest)); return Math.max(4, Math.ceil(highest / (magnitude / 2)) * (magnitude / 2)); }
export function managementQuery(values: Record<string, string | number | boolean | undefined>) { const query = new URLSearchParams(); for (const [key, value] of Object.entries(values)) if (value !== undefined && value !== '') query.set(key, String(value)); return query.toString(); }
export function managementDateRange(from: string, to: string) {
  for (const value of [from, to]) if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`)) || new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value)) throw new Error('Nhập ngày hợp lệ theo YYYY-MM-DD.');
  if (from && to && from > to) throw new Error('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
  return { from: from ? `${from}T00:00:00+07:00` : '', to: to ? `${new Date(Date.parse(`${to}T00:00:00Z`) + 86400000).toISOString().slice(0, 10)}T00:00:00+07:00` : '' };
}
export const referralStatusLabels: Record<string, string> = { NO_ORDER: 'Chưa đặt hàng', PROCESSING: 'Đang xử lý đơn hàng', SHIPPING: 'Đang giao hàng', PROTECTION: 'Trong 7 ngày bảo vệ', QUALIFIED: 'Giới thiệu hợp lệ', CANCELLED_OR_RETURNED: 'Đơn hủy / hoàn trả', INVALID: 'Không hợp lệ', PENDING: 'Chưa đủ điều kiện', HELD: 'Tạm giữ kiểm tra', ISSUED: 'Đã cấp', AWAITING_APPROVAL: 'Chờ duyệt trao thưởng', FAILED: 'Cấp thưởng thất bại', ACTIVE: 'Đang áp dụng', SCHEDULED: 'Chờ áp dụng', DRAFT: 'Bản nháp', SUPERSEDED: 'Đã thay thế', REPLACED: 'Đã thay thế', CANCELLED: 'Đã hủy' };
export function referralDate(value?: string | null) { if (!value) return 'Chưa ghi nhận'; const date = new Date(value); return Number.isNaN(date.getTime()) ? 'Chưa ghi nhận' : new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' }).format(date); }
