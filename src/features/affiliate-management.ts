import type { ProgramPage } from './referral-program';
export type ManagedProduct = { id: string; name: string; imageUrl: string; categoryName: string; storeId: string | null; storeName: string; price: number; enabled: boolean; shopCommissionRate: number; platformCommissionRate: number; commissionRate: number; suspended: boolean; suspensionReason: string; revision: number; orderCount: number; shopCommissionAmount: number; platformFeeRate: number; estimatedShopNet: number };
export type AffiliateSummary = { productCount: number; orderCount: number; sales: number; pendingShopCommission: number; settledShopCommission: number; platformCommission: number; shopCount: number; collaboratorCount: number };
export type AffiliateOrder = { id: string; orderId: string; orderCode: string; productId: string; productName: string; storeId: string | null; storeName: string; quantity: number; baseAmount: number; shopCommissionRate: number; platformCommissionRate: number; shopCommissionAmount: number; platformCommissionAmount: number; commissionAmount: number; orderStatus: string; status: string; createdAt: string; expectedSettlementAt: string | null; reversedShopAmount: number; reversedPlatformAmount: number };
export type Sponsorship = { id: string; name: string; description: string; status: string; scope: string; rate: number; budget: number; committedAmount: number; settledAmount: number; remainingAmount: number; releasedAmount: number; perOrderCap: number | null; priority: number; startsAt: string; endsAt: string; targetIds: string[]; revision: number };
export type SponsorshipForm = { name: string; description: string; status: string; scope: string; rate: string; budget: string; perOrderCap: string; priority: string; startsAt: string; endsAt: string; targetIds: string[]; expectedRevision: number };
export type AffiliateTarget = { id: string; name: string };
export type AffiliateStore = AffiliateTarget & { suspended: boolean; suspensionReason: string; revision: number };
export function readAffiliatePage<T>(value: unknown): ProgramPage<T> {
  const data = value as ProgramPage<T> | null;
  if (!data || !Array.isArray(data.items) || !Number.isInteger(data.page) || !Number.isInteger(data.pageSize)) throw new Error('Dữ liệu Affiliate không hợp lệ.');
  return data;
}
export function sponsorshipHistoryPath(page: number, search: string, status: string) {
  const query = new URLSearchParams({ page: String(page), pageSize: '20' });
  if (search.trim()) query.set('search', search.trim().slice(0, 200));
  if (status) query.set('status', status);
  return `/admin/affiliate/sponsorships?${query}`;
}
export function sponsorshipCalendarDays(month: string): (string | null)[] {
  if (!/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(month)) return [];
  const first = new Date(`${month}-01T00:00:00Z`);
  const last = new Date(first); last.setUTCMonth(last.getUTCMonth() + 1); last.setUTCDate(0);
  const offset = (first.getUTCDay() + 6) % 7, count = last.getUTCDate();
  return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, index) => index < offset || index >= offset + count ? null : `${month}-${String(index - offset + 1).padStart(2, '0')}`);
}
export function readManagementSummary(value: unknown): AffiliateSummary {
  const data = value as AffiliateSummary | null;
  if (!data || !['productCount','orderCount','sales','pendingShopCommission','settledShopCommission'].every(key => typeof data[key as keyof AffiliateSummary] === 'number')) throw new Error('Dữ liệu tổng quan Affiliate không hợp lệ.');
  return data;
}
export function vietnamMonth(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA',{ timeZone: 'Asia/Ho_Chi_Minh',year: 'numeric',month: '2-digit' }).formatToParts(now);
  return `${parts.find(x => x.type === 'year')?.value}-${parts.find(x => x.type === 'month')?.value}`;
}
export function vietnamDateInput(value: string): string {
  const parts = new Intl.DateTimeFormat('en-CA',{ timeZone: 'Asia/Ho_Chi_Minh',year: 'numeric',month: '2-digit',day: '2-digit',hour: '2-digit',minute: '2-digit',hourCycle: 'h23' }).formatToParts(new Date(value));
  const part = (name: string) => parts.find(x => x.type === name)?.value;
  return `${part('year')}-${part('month')}-${part('day')} ${part('hour')}:${part('minute')}`;
}
export function sponsorshipRequest(form: SponsorshipForm) {
  const rate = Number(form.rate.replace(',','.'))/100, budget = Number(form.budget), cap = form.perOrderCap.trim() ? Number(form.perOrderCap) : null, priority = Number(form.priority);
  if (!form.name.trim()) throw new Error('Nhập tên chương trình tài trợ.');
  if (!form.rate.trim() || !Number.isFinite(rate) || rate <= 0 || rate > .1) throw new Error('Tỷ lệ tài trợ phải lớn hơn 0% và tối đa 10%.');
  if (!form.budget.trim() || !Number.isFinite(budget) || budget <= 0 || cap !== null && (!Number.isFinite(cap) || cap <= 0) || !Number.isInteger(priority)) throw new Error('Ngân sách, giới hạn mỗi đơn và độ ưu tiên phải hợp lệ.');
  if (!['ALL','CATEGORY','STORE','PRODUCT'].includes(form.scope) || form.scope !== 'ALL' && !form.targetIds.length) throw new Error('Chọn đối tượng thuộc phạm vi tài trợ.');
  const parseDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) return new Date(NaN);
    const parsed = new Date(`${value.replace(' ','T')}:00+07:00`);
    return Number.isFinite(parsed.getTime()) && vietnamDateInput(parsed.toISOString()) === value ? parsed : new Date(NaN);
  };
  const start = parseDate(form.startsAt),end = parseDate(form.endsAt);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) throw new Error('Thời gian kết thúc phải sau thời gian bắt đầu (giờ Việt Nam).');
  return { name: form.name.trim(),description: form.description.trim(),status: form.status,scope: form.scope,rate,budget,perOrderCap: cap,priority,startsAt: start.toISOString(),endsAt: end.toISOString(),targetIds: form.scope === 'ALL' ? [] : [...new Set(form.targetIds)],expectedRevision: form.expectedRevision };
}
export const affiliatePercent = (rate: number) => `${(rate*100).toLocaleString('vi-VN')}%`;
export const affiliateStateLabels: Record<string,string> = { PENDING: 'Chờ quyết toán',APPROVED: 'Đã quyết toán',PAID: 'Đã chi trả',REVERSED: 'Đã thu hồi',CANCELLED: 'Đã hủy',HELD: 'Tạm giữ',DELIVERED: 'Đã giao',COMPLETED: 'Hoàn thành' };
