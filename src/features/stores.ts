import type { DateRange } from './dashboard';
export type StoreStatus = 'all' | 'active' | 'pending' | 'inactive';
export type StoreFilters = { search: string; status: StoreStatus; verification: string; joined: string; sort: string; page: number };
export type StoreRow = { id: string; name: string; slug: string; logoUrl: string; ownerName: string; email: string; phone: string; createdAt: string; updatedAt: string; status: Exclude<StoreStatus, 'all'>; isVerified: boolean; active: boolean; ownerSuspended?: boolean; canSuspendOwner?: boolean };
export type StoreSummary = { total: number; pending: number; active: number; inactive: number; growth: number | null };
export type StorePage = { items: StoreRow[]; page: number; pageSize: number; totalItems: number };
export type StorePreview = { id: string; title: string; subtitle: string; value: number | null; createdAt: string | null };
export type StoreProduct = { id: string; name: string; sku: string; imageUrl: string; categoryName: string; brandName: string; description: string; basePrice: number; salePrice: number | null; stockQuantity: number; reservedQuantity: number; availableStock: number; variantCount: number; status: number; isDeleted: boolean; createdAt: string; updatedAt: string };
export type StoreOrder = { id: string; code: string; status: string; paymentStatus: string; paymentMethod: string; recipientName: string; recipientPhone: string; totalAmount: number; itemCount: number; quantity: number; createdAt: string; firstItem: null | { productId: string; name: string; imageUrl: string; quantity: number } };
export type StoreReview = { id: string; displayName: string; rating: number; content: string; createdAt: string | null; reply: null | { content: string; storeName: string; updatedAt: string } };
export type StoreSection = 'products' | 'orders' | 'reviews' | 'history';
export type StoreSectionPages = Record<StoreSection, number>;
export type StoreSectionPage = { page: number; pageSize: number; totalItems: number };
export const initialSectionPages: StoreSectionPages = { products: 1, orders: 1, reviews: 1, history: 1 };
export function storeDetailQuery(days: number, pages: StoreSectionPages, ordersRange?: DateRange) {
  return new URLSearchParams({ days: String(days), pageSize: '10', ...(ordersRange ? { ordersFrom: ordersRange.from, ordersTo: ordersRange.to } : {}), ...Object.fromEntries(Object.entries(pages).map(([key, value]) => [`${key}Page`, String(value)])) }).toString();
}
export type StoreDetail = { orderDetails?: StoreOrder[]; pagination?: Record<StoreSection, StoreSectionPage>; productDetails?: StoreProduct[]; reviewDetails?: StoreReview[]; store: StoreRow; description: string; categories: string; stats: { products: number; orders: number; sales: number; rating: number | null; reviews: number }; verification: null | { id: string; legalName: string; taxCode: string; representativeName: string; status: number; rejectionReason: string | null; createdAt: string; documents: string[] }; products: StorePreview[]; orders: StorePreview[]; reviews: StorePreview[]; history: StorePreview[] };
export type StoreInput = { name: string; slug: string; email: string; phone: string; description: string; updatedAt?: string };
export const statusLabels = { all: 'Tất cả', active: 'Đang hoạt động', pending: 'Chờ duyệt', inactive: 'Ngừng hoạt động' };
export function storeActivityActions(store: Pick<StoreRow, 'active' | 'ownerSuspended' | 'canSuspendOwner'>) {
  return { reopen: !store.active, sellingDisabled: store.ownerSuspended === true, suspendDisabled: store.ownerSuspended === true || store.canSuspendOwner !== true };
}
export function storeReviews(detail: Pick<StoreDetail, 'reviewDetails' | 'reviews'>): StoreReview[] {
  return detail.reviewDetails ?? detail.reviews.map(r => ({ id: r.id, displayName: 'Khách hàng', rating: r.value ?? 0, content: r.title, createdAt: r.createdAt, reply: null }));
}
export function formatReviewTime(value: string) {
  return new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', day: '2-digit', month: '2-digit', year: '2-digit' }).format(new Date(value)).replace(',', '');
}
export const initialFilters = (status?: string): StoreFilters => ({ search: '', status: ['active','pending','inactive'].includes(status ?? '') ? status as StoreStatus : 'all', verification: 'all', joined: 'all', sort: 'newest', page: 1 });
export function storeQuery(filters: StoreFilters) { return new URLSearchParams({ ...filters, page: String(filters.page), pageSize: '8' }).toString(); }
export function storeSlug(name: string) { return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 200); }
export function validateStore(input: StoreInput) {
  if (input.name.trim().length < 2 || input.name.trim().length > 200) return 'Tên cửa hàng cần từ 2 đến 200 ký tự.';
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug) || input.slug.length < 2 || input.slug.length > 200) return 'Đường dẫn chỉ gồm chữ thường, số và dấu gạch ngang.';
  if (input.email.length > 255 || input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return 'Email không hợp lệ.';
  if (input.phone && !/^[+0-9 ().-]{6,20}$/.test(input.phone)) return 'Số điện thoại không hợp lệ.';
  return input.description.length > 5000 ? 'Mô tả tối đa 5.000 ký tự.' : '';
}
const count = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const text = (v: unknown): v is string => typeof v === 'string';
const date = (v: unknown): v is string => text(v) && Number.isFinite(Date.parse(v));
function row(value: unknown): value is StoreRow { const s = value as StoreRow | null; return !!s && ['id','name','slug','logoUrl','ownerName','email','phone'].every(k => text(s[k as 'id'])) && !!s.id && date(s.createdAt) && date(s.updatedAt) && ['active','pending','inactive'].includes(s.status) && typeof s.active === 'boolean' && typeof s.isVerified === 'boolean' && (s.ownerSuspended === undefined || typeof s.ownerSuspended === 'boolean') && (s.canSuspendOwner === undefined || typeof s.canSuspendOwner === 'boolean'); }
const invalid = () => new Error('Dữ liệu cửa hàng không hợp lệ. Vui lòng thử lại.');
export function decodeStoreSummary(value: unknown): StoreSummary { const s = value as StoreSummary | null; if (!s || ![s.total,s.active,s.pending,s.inactive].every(count) || s.total !== s.active+s.pending+s.inactive || s.growth !== null && !Number.isFinite(s.growth)) throw invalid(); return s; }
export function decodeStorePage(value: unknown): StorePage { const p = value as StorePage | null; if (!p || !Array.isArray(p.items) || !p.items.every(row) || !count(p.totalItems) || !count(p.page) || p.page < 1 || !count(p.pageSize) || p.pageSize < 1 || p.pageSize > 50 || p.items.length > p.pageSize) throw invalid(); return p; }
export function decodeStoreDetail(value: unknown): StoreDetail {
  const d = value as StoreDetail | null;
  if (!d || !row(d.store) || !text(d.description) || !text(d.categories) || !d.stats || ![d.stats.products,d.stats.orders,d.stats.reviews].every(count) || !Number.isFinite(d.stats.sales) || d.stats.rating !== null && (!Number.isFinite(d.stats.rating) || d.stats.rating < 1 || d.stats.rating > 5)
    || !['products','orders','reviews','history'].every(key => Array.isArray(d[key as 'products']) && d[key as 'products'].length <= 20 && d[key as 'products'].every(p => p && text(p.id) && text(p.title) && text(p.subtitle) && (p.value === null || Number.isFinite(p.value)) && (p.createdAt === null || date(p.createdAt))))
    || d.reviewDetails !== undefined && (!Array.isArray(d.reviewDetails) || d.reviewDetails.length > 20 || !d.reviewDetails.every(r => r && text(r.id) && text(r.displayName) && Number.isInteger(r.rating) && r.rating >= 1 && r.rating <= 5 && text(r.content) && date(r.createdAt) && (r.reply === null || r.reply && text(r.reply.content) && text(r.reply.storeName) && date(r.reply.updatedAt))))
    || d.verification !== null && (!d.verification || !text(d.verification.id) || ![0,1,2].includes(d.verification.status) || !['legalName','taxCode','representativeName'].every(k => text(d.verification![k as 'legalName'])) || !Array.isArray(d.verification.documents) || !d.verification.documents.every(k => ['license','identityFront','identityBack'].includes(k)))) throw invalid();
  if (d.pagination !== undefined && (!d.pagination || !(['products', 'orders', 'reviews', 'history'] as const).every(key => {
    const p = d.pagination![key];
    return p && count(p.page) && p.page >= 1 && count(p.pageSize) && p.pageSize >= 1 && p.pageSize <= 20 && count(p.totalItems)
      && p.page <= Math.max(1, Math.ceil(p.totalItems / p.pageSize)) && d[key].length <= p.pageSize;
  }))) throw invalid();
  if (d.productDetails !== undefined && (!Array.isArray(d.productDetails) || d.productDetails.length !== d.products.length
    || !d.productDetails.every((p, i) => p && p.id === d.products[i].id
      && [p.id, p.name, p.sku, p.imageUrl, p.categoryName, p.brandName, p.description].every(text) && p.description.length <= 500
      && Number.isFinite(p.basePrice) && p.basePrice >= 0 && (p.salePrice === null || Number.isFinite(p.salePrice) && p.salePrice >= 0)
      && [p.stockQuantity, p.reservedQuantity, p.availableStock, p.variantCount].every(count)
      && Number.isInteger(p.status) && typeof p.isDeleted === 'boolean' && date(p.createdAt) && date(p.updatedAt)))) throw invalid();
  if (d.orderDetails !== undefined && (!Array.isArray(d.orderDetails) || d.orderDetails.length !== d.orders.length
    || !d.orderDetails.every((o, i) => o && o.id === d.orders[i].id
      && [o.id, o.code, o.status, o.paymentStatus, o.paymentMethod, o.recipientName, o.recipientPhone].every(text)
      && Number.isFinite(o.totalAmount) && o.totalAmount >= 0 && count(o.itemCount) && count(o.quantity) && date(o.createdAt)
      && (o.firstItem === null || o.firstItem && [o.firstItem.productId, o.firstItem.name, o.firstItem.imageUrl].every(text) && count(o.firstItem.quantity) && o.firstItem.quantity >= 1)))) throw invalid();
  return d;
}
