import type { DateRange } from './dashboard';

export const voucherStatusLabels = { ACTIVE: 'Đang diễn ra', UPCOMING: 'Sắp diễn ra', EXPIRED: 'Hết hạn', EXHAUSTED: 'Hết lượt', DISABLED: 'Vô hiệu hóa', REFERRAL_TEMPLATE: 'Mẫu thưởng riêng' };
export type VoucherStatus = keyof typeof voucherStatusLabels;
export type ManagedVoucher = { id: string; storeId: string | null; storeName: string; code: string; name: string; description: string; discountType: 'FIXED' | 'PERCENT' | 'SHIPPING'; discountValue: number; maxDiscount: number | null; minOrderAmount: number; usageLimit: number | null; perUserLimit: number; usedCount: number; claimedCount: number; startsAt: string; expiresAt: string; status: VoucherStatus; productIds: string[]; canEdit: boolean; createdAt: string; updatedAt: string; disabledReason: string | null };
export type VoucherPagination<T> = { items: T[]; page: number; pageSize: number; totalItems: number };
export type VoucherPage = { vouchers: VoucherPagination<ManagedVoucher>; statistics: { active: number; upcoming: number; used: number } };
export type VoucherDetail = { voucher: ManagedVoucher; usages: VoucherPagination<{ id: string; orderId: string; discountAmount: number; status: string; createdAt: string }>; actions: { action: string; reason: string | null; createdAt: string }[] };
export type VoucherFilters = { scope: 'PLATFORM' | 'SHOP'; search: string; status: string; storeId: string; page: number; pageSize: number };
export const initialVoucherFilters: VoucherFilters = { scope: 'PLATFORM', search: '', status: 'ALL', storeId: '', page: 1, pageSize: 10 };
export function voucherQuery(filters: VoucherFilters, range: DateRange | null) {
  return new URLSearchParams(Object.entries({ ...filters, ...(range ? { from: `${range.from}T00:00:00+07:00`, to: `${range.to}T23:59:59.999+07:00` } : {}) }).filter(([, v]) => v !== '').map(([key, value]) => [key, String(value)])).toString();
}
export const usagePercent = (used: number, limit: number | null) => limit === null ? null : Math.min(100, Math.max(0, Math.round(used / limit * 100)));
export const voucherMoney = (value: number) => `${value.toLocaleString('vi-VN')} đ`;
export const voucherDiscount = (v: ManagedVoucher) => v.discountType === 'PERCENT' ? `Giảm ${v.discountValue.toLocaleString('vi-VN')}%` : `${v.discountType === 'SHIPPING' ? 'Phí ship: ' : 'Giảm '}${voucherMoney(v.discountValue)}`;
export const voucherIssuer = (v: ManagedVoucher) => v.storeId === null ? 'Sàn BCA' : v.storeName || 'Shop';
export const voucherProgram = (v: ManagedVoucher) => v.description.trim().split(/\r?\n/)[0] || (v.name !== v.code ? v.name : '') || '—';
export const voucherDate = (value: string) => new Date(value).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' });
const count = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0;
const amount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const date = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v));
const invalid = () => new Error('Dữ liệu voucher không hợp lệ. Vui lòng thử lại.');
export function readVoucher(value: unknown): ManagedVoucher {
  const v = value as ManagedVoucher | null;
  if (!v || !['id','storeName','code','name','description'].every(k => typeof v[k as 'id'] === 'string') || !v.id || !v.code
    || !(v.storeId === null || typeof v.storeId === 'string' && !!v.storeId) || !Object.hasOwn(voucherStatusLabels, v.status)
    || !['FIXED','PERCENT','SHIPPING'].includes(v.discountType) || ![v.discountValue,v.minOrderAmount].every(amount) || !(v.maxDiscount === null || amount(v.maxDiscount))
    || !(v.usageLimit === null || count(v.usageLimit) && v.usageLimit >= 1) || ![v.usedCount,v.claimedCount,v.perUserLimit].every(count) || v.perUserLimit < 1
    || ![v.startsAt,v.expiresAt,v.createdAt,v.updatedAt].every(date) || !Array.isArray(v.productIds) || !v.productIds.every(id => typeof id === 'string')
    || typeof v.canEdit !== 'boolean' || !(v.disabledReason === null || typeof v.disabledReason === 'string')) throw invalid();
  return v;
}
function pagination(value: unknown): VoucherPagination<unknown> {
  const p = value as VoucherPagination<unknown> | null;
  if (!p || !count(p.page) || p.page < 1 || !count(p.pageSize) || p.pageSize < 1 || p.pageSize > 100 || !count(p.totalItems) || !Array.isArray(p.items) || p.items.length > p.pageSize || p.items.length > p.totalItems) throw invalid();
  return p;
}
export function readVoucherPage(value: unknown): VoucherPage {
  const p = value as VoucherPage | null;
  if (!p || !p.statistics || ![p.statistics.active,p.statistics.upcoming,p.statistics.used].every(count)) throw invalid();
  const page = pagination(p.vouchers);
  return { vouchers: { ...page, items: page.items.map(readVoucher) }, statistics: p.statistics };
}
export function readVoucherDetail(value: unknown): VoucherDetail {
  const d = value as VoucherDetail | null;
  if (!d || !Array.isArray(d.actions) || !d.actions.every(a => a && typeof a.action === 'string' && (a.reason === null || typeof a.reason === 'string') && date(a.createdAt))) throw invalid();
  pagination(d.usages);
  if (!d.usages.items.every(u => u && typeof u.id === 'string' && typeof u.orderId === 'string' && typeof u.status === 'string' && amount(u.discountAmount) && date(u.createdAt))) throw invalid();
  return { ...d, voucher: readVoucher(d.voucher) };
}
export type PlatformVoucherDraft = { code: string; description: string; discountType: ManagedVoucher['discountType']; discountValue: string; maxDiscount: string; minOrderAmount: string; usageLimit: string; perUserLimit: string; startsAt: string; expiresAt: string };
export function voucherTimeInput(value: string) {
  const iso = new Date(Date.parse(value) + 7*3600000).toISOString();
  return `${iso.slice(8,10)}/${iso.slice(5,7)}/${iso.slice(0,4)} ${iso.slice(11,16)}`;
}
export function parseVoucherTime(value: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/.exec(value.trim());
  if (!m || Number(m[3]) < 2000 || Number(m[3]) > 2100) return NaN;
  const time = Date.parse(`${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:00+07:00`);
  return Number.isFinite(time) && voucherTimeInput(new Date(time).toISOString()) === value.trim() ? time : NaN;
}
export function newVoucherDraft(now = Date.now()): PlatformVoucherDraft {
  return { code: '', description: '', discountType: 'FIXED', discountValue: '', maxDiscount: '', minOrderAmount: '0', usageLimit: '1000', perUserLimit: '1', startsAt: voucherTimeInput(new Date(now+300000).toISOString()), expiresAt: voucherTimeInput(new Date(now+7*86400000).toISOString()) };
}
export function validatePlatformVoucher(d: PlatformVoucherDraft, now = Date.now()) {
  const start = parseVoucherTime(d.startsAt), end = parseVoucherTime(d.expiresAt);
  const money = (value: string) => /^\d+(?:\.\d{1,2})?$/.test(value.trim()) && Number.isFinite(Number(value)) && Number(value) <= Number.MAX_SAFE_INTEGER;
  const integer = (value: string) => /^\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 2147483647;
  const error = !/^[A-Za-z0-9_-]{3,50}$/.test(d.code.trim()) ? 'Mã voucher cần 3–50 chữ, số, dấu - hoặc _.'
    : !d.description.trim() || d.description.length > 10000 ? 'Nhập tên chương trình / mô tả, tối đa 10.000 ký tự.'
    : !money(d.discountValue) || Number(d.discountValue) <= 0 || d.discountType === 'PERCENT' && Number(d.discountValue) > 100 ? 'Giá trị giảm không hợp lệ; tỷ lệ tối đa 100%.'
    : !money(d.minOrderAmount) || d.maxDiscount !== '' && (!money(d.maxDiscount) || Number(d.maxDiscount) <= 0) ? 'Đơn tối thiểu hoặc mức giảm tối đa không hợp lệ.'
    : d.discountType === 'PERCENT' && !d.maxDiscount ? 'Voucher phần trăm cần mức giảm tối đa để giữ ngân sách.'
    : !integer(d.perUserLimit) || !integer(d.usageLimit) || Number(d.perUserLimit) > Number(d.usageLimit) ? 'Giới hạn phải là số nguyên dương; mỗi người không vượt tổng lượt.'
    : !Number.isFinite(start) || !Number.isFinite(end) || end <= start || end <= now ? 'Nhập ngày giờ DD/MM/YYYY HH:mm; kết thúc phải sau bắt đầu và sau hiện tại.' : '';
  return { error, input: { code: d.code.trim().toUpperCase(), name: d.code.trim().toUpperCase(), description: d.description.trim(), discountType: d.discountType, discountValue: Number(d.discountValue), maxDiscount: d.discountType !== 'FIXED' && d.maxDiscount ? Number(d.maxDiscount) : null, minOrderAmount: Number(d.minOrderAmount), usageLimit: d.usageLimit ? Number(d.usageLimit) : null, perUserLimit: Number(d.perUserLimit), startsAt: Number.isFinite(start) ? new Date(start).toISOString() : '', expiresAt: Number.isFinite(end) ? new Date(end).toISOString() : '', targets: [], storeId: null, isActive: true, pointCost: 0, minLevel: 1, isFlashSale: false } };
}
