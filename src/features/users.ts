import type { StoreOrder, StorePreview } from './stores';
export type UserRow = { id: string; fullName: string; nickname: string; avatarUrl: string; email: string; phone: string; role: string; active: boolean; emailVerified: boolean; phoneVerified: boolean; createdAt: string; updatedAt: string; lastLoginAt: string | null };
export type UserSummary = { total: number; active: number; locked: number; verified: number };
export type UserFilters = { search: string; status: string; verification: string; joined: string; sort: string; page: number };
export type UserPage<T> = { items: T[]; page: number; pageSize: number; totalItems: number };
export type UserOrder = { recipientName: string; recipientPhone: string; paymentMethod: string; itemCount: number; id: string; code: string; status: string; paymentStatus: string; totalAmount: number; quantity: number; productName: string; imageUrl: string; createdAt: string };
export type UserStore = { id: string; name: string; slug: string; logoUrl: string; active: boolean; verified: boolean; createdAt: string };
export type UserReview = { id: string; productName: string; storeName: string; rating: number; content: string; visible: boolean; replyContent: string | null; createdAt: string };
export type UserHistory = { id: string; action: string; reason: string; actorName: string; createdAt: string };
export type UserDetail = { user: UserRow; dateOfBirth: string | null; referralCode: string; stats: { orders: number; completedValue: number; stores: number; reviews: number }; orders: UserPage<UserOrder>; stores: UserPage<UserStore>; reviews: UserPage<UserReview>; history: UserPage<UserHistory> };
export type UserSection = 'orders' | 'stores' | 'reviews' | 'history';
export type UserPages = Record<UserSection, number>;
export const initialUserPages: UserPages = { orders: 1, stores: 1, reviews: 1, history: 1 };
export const initialUserFilters: UserFilters = { search: '', status: 'all', verification: 'all', joined: 'all', sort: 'newest', page: 1 };
export const userStatusLabels: Record<string, string> = { all: 'Tất cả', active: 'Đang hoạt động', locked: 'Bị khóa' };
export const userRoleLabel = (role: string) => ({ Customer: 'Khách hàng', Seller: 'Người bán', Dealer: 'Đại lý', Member: 'Thành viên' } as Record<string, string>)[role] ?? (role || 'Người dùng');
export const userHistoryLabel = (action: string) => ({ SUSPEND_ACCOUNT: 'Khóa tài khoản', ACTIVATE_ACCOUNT: 'Mở khóa tài khoản', CREATE_ACCOUNT: 'Tạo tài khoản', UPDATE_ACCOUNT: 'Cập nhật tài khoản' } as Record<string, string>)[action] ?? action;
export function userQuery(filters: UserFilters) { return new URLSearchParams({ ...filters, page: String(filters.page), pageSize: '8' }).toString(); }
export function userDetailQuery(pages: UserPages) { return new URLSearchParams({ pageSize: '10', ...Object.fromEntries(Object.entries(pages).map(([key, value]) => [`${key}Page`, String(value)])) }).toString(); }

const text = (v: unknown): v is string => typeof v === 'string';
const amount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const count = (v: unknown): v is number => amount(v) && Number.isInteger(v);
const date = (v: unknown): v is string => text(v) && Number.isFinite(Date.parse(v));
const invalid = () => new Error('Dữ liệu người dùng không hợp lệ. Vui lòng thử lại.');
function row(value: unknown): value is UserRow {
  const u = value as UserRow | null;
  return !!u && !!u.id && [u.id, u.fullName, u.nickname, u.avatarUrl, u.email, u.phone, u.role].every(text) && !['Admin', 'SuperAdmin'].includes(u.role)
    && [u.active, u.emailVerified, u.phoneVerified].every(v => typeof v === 'boolean') && date(u.createdAt) && date(u.updatedAt) && (u.lastLoginAt === null || date(u.lastLoginAt));
}
function page(value: unknown, item: (value: unknown) => boolean, maxSize = 20) {
  const p = value as UserPage<unknown> | null;
  return !!p && Array.isArray(p.items) && count(p.totalItems) && count(p.page) && p.page >= 1 && count(p.pageSize) && p.pageSize >= 1 && p.pageSize <= maxSize
    && p.page <= Math.max(1, Math.ceil(p.totalItems / p.pageSize)) && p.items.length <= p.pageSize && p.items.every(item);
}
export function decodeUserSummary(value: unknown): UserSummary {
  const s = value as UserSummary | null;
  if (!s || ![s.total, s.active, s.locked, s.verified].every(count) || s.active + s.locked !== s.total || s.verified > s.total) throw invalid();
  return s;
}
export function decodeUserPage(value: unknown): UserPage<UserRow> { if (!page(value, row, 50)) throw invalid(); return value as UserPage<UserRow>; }
export function decodeUserDetail(value: unknown): UserDetail {
  const d = value as UserDetail | null;
  if (!d || !row(d.user) || !text(d.referralCode) || !(d.dateOfBirth === null || date(d.dateOfBirth) && /^\d{4}-\d{2}-\d{2}$/.test(d.dateOfBirth) && new Date(d.dateOfBirth).toISOString().slice(0, 10) === d.dateOfBirth)
    || !d.stats || ![d.stats.orders, d.stats.stores, d.stats.reviews].every(count) || !amount(d.stats.completedValue)
    || !page(d.orders, v => { const o = v as UserOrder | null; return !!o && [o.id, o.code, o.status, o.paymentStatus, o.paymentMethod, o.recipientName, o.recipientPhone, o.productName, o.imageUrl].every(text) && count(o.quantity) && count(o.itemCount) && amount(o.totalAmount) && date(o.createdAt); })
    || !page(d.stores, v => { const s = v as UserStore | null; return !!s && [s.id, s.name, s.slug, s.logoUrl].every(text) && typeof s.active === 'boolean' && typeof s.verified === 'boolean' && date(s.createdAt); })
    || !page(d.reviews, v => { const r = v as UserReview | null; return !!r && [r.id, r.productName, r.storeName, r.content].every(text) && count(r.rating) && r.rating >= 1 && r.rating <= 5 && typeof r.visible === 'boolean' && (r.replyContent === null || text(r.replyContent)) && date(r.createdAt); })
    || !page(d.history, v => { const h = v as UserHistory | null; return !!h && [h.id, h.action, h.reason, h.actorName].every(text) && date(h.createdAt); })
    || d.orders.totalItems !== d.stats.orders || d.stores.totalItems !== d.stats.stores || d.reviews.totalItems !== d.stats.reviews) throw invalid();
  return d;
}

export function userOrderList(items: UserOrder[]): { orders: StorePreview[]; orderDetails: StoreOrder[] } {
  return { orders: items.map(o => ({ id: o.id, title: o.code, subtitle: o.status, value: o.totalAmount, createdAt: o.createdAt })), orderDetails: items.map(o => ({ ...o, firstItem: o.itemCount ? { productId: "", name: o.productName, imageUrl: o.imageUrl, quantity: o.quantity } : null })) };
}
