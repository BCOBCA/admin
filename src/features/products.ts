import type { DateRange } from './dashboard';

export type ProductFilters = { search: string; storeId: string; categoryId: string; minPrice: string; maxPrice: string; status: string; stock: string; sort: string; page: number; pageSize: number };
export const initialProductFilters: ProductFilters = { search: '', storeId: '', categoryId: '', minPrice: '', maxPrice: '', status: 'all', stock: 'all', sort: 'newest', page: 1, pageSize: 10 };
export type ProductRow = { id: string; storeId: string; storeName: string; categoryId: string; categoryName: string; name: string; sku: string; imageUrl: string; price: number; availableStock: number; status: number; createdAt: string; sold: number; revenue: number; rating: number | null };
export type ProductPage = { items: ProductRow[]; page: number; pageSize: number; totalItems: number; summary: { total: number; sold: number; revenue: number; rating: number | null }; stores: { id: string; name: string }[]; categories: { id: string; name: string }[] };
export function priceError(min: string, max: string) {
  if ([min, max].some(value => value !== '' && (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))))) return 'Giá phải là số nguyên không âm hợp lệ.';
  return min !== '' && max !== '' && Number(min) > Number(max) ? 'Giá từ không được lớn hơn giá đến.' : '';
}
export function productQuery(filters: ProductFilters, range: DateRange) {
  const values = { ...filters, ...range };
  return new URLSearchParams(Object.entries(values).filter(([, value]) => value !== '').map(([key, value]) => [key, String(value)])).toString();
}
export function productStatus(product: Pick<ProductRow, 'status' | 'availableStock'>) {
  return product.status !== 1 ? 'Tạm ẩn' : product.availableStock === 0 ? 'Hết hàng' : 'Đang bán';
}
const count = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;
const amount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const rating = (value: unknown) => value === null || typeof value === 'number' && Number.isFinite(value) && value >= 1 && value <= 5;
export function decodeProducts(value: unknown): ProductPage {
  const p = value as ProductPage | null;
  if (!p || !count(p.page) || p.page < 1 || ![10, 20, 50].includes(p.pageSize) || !count(p.totalItems)
    || !p.summary || !count(p.summary.total) || !count(p.summary.sold) || !amount(p.summary.revenue) || !rating(p.summary.rating)
    || !Array.isArray(p.items) || p.items.length > p.pageSize || p.items.length > p.totalItems || p.page > Math.max(1, Math.ceil(p.totalItems / p.pageSize))
    || !p.items.every(row => row && ['id', 'storeId', 'storeName', 'categoryId', 'categoryName', 'name', 'sku', 'imageUrl', 'createdAt'].every(key => typeof row[key as 'id'] === 'string')
      && !!row.id && !!row.storeId && Number.isFinite(Date.parse(row.createdAt)) && amount(row.price) && count(row.availableStock) && count(row.sold) && amount(row.revenue) && Number.isInteger(row.status) && rating(row.rating))
    || ![p.stores, p.categories].every(options => Array.isArray(options) && options.every(option => option && typeof option.id === 'string' && !!option.id && typeof option.name === 'string')))
    throw new Error('Dữ liệu sản phẩm không hợp lệ. Vui lòng thử lại.');
  return p;
}
export function productCsv(rows: ProductRow[]) {
  const cell = (value: string | number) => `"${String(value).replace(/^[\s]*[=+@-]/, match => `'${match}`).replaceAll('"', '""')}"`;
  return '\uFEFF' + [['Tên sản phẩm', 'Mã SP', 'Shop', 'Danh mục', 'Giá', 'Tồn khả dụng', 'Đã bán (kỳ)', 'Doanh thu (kỳ)', 'Trạng thái'], ...rows.map(p => [p.name, p.sku, p.storeName, p.categoryName, p.price, p.availableStock, p.sold, p.revenue, productStatus(p)])].map(row => row.map(cell).join(',')).join('\r\n');
}
