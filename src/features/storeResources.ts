import type { StoreProduct } from './stores';

export type ResourceStore = { id: string; name: string };
export type ProductVariant = { id: string; name: string; sku: string; price: number; salePrice: number | null; stock: number; reserved: number; available: number; active: boolean };
export type SpecificationGroup = { name: string; items: { key: string; label: string; value: unknown; unit: string | null }[] };
export type ProductResource = { id: string; store: ResourceStore; product: StoreProduct; description: string; images: string[]; variants: ProductVariant[]; specifications: SpecificationGroup[]; shippingWeightGrams: number | null; shippingLengthCm: number | null; shippingWidthCm: number | null; shippingHeightCm: number | null };
export type OrderLine = { id: string; productId: string; name: string; sku: string; variantName: string; imageUrl: string; quantity: number; unitPrice: number; discount: number; total: number };
export type OrderResource = OrderDetails & { store: ResourceStore };
export type UserOrderResource = OrderDetails & { userId: string; userName: string; shippingFee: number; shippingDiscount: number };
export type OrderDetails = { id: string; code: string; status: string; paymentStatus: string; paymentMethod: string; recipientName: string; recipientPhone: string; shippingAddress: string; note: string; createdAt: string; confirmedAt: string | null; completedAt: string | null; cancelledAt: string | null; paidAt: string | null; subtotal: number; discount: number; totalAmount: number; itemCount: number; items: OrderLine[]; shipments: { id: string; carrier: string; trackingCode: string; status: string; shippedAt: string | null; deliveredAt: string | null }[]; history: { oldStatus: string; newStatus: string; note: string; createdAt: string }[] };

const text = (v: unknown): v is string => typeof v === 'string';
const amount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const count = (v: unknown): v is number => amount(v) && Number.isInteger(v);
const date = (v: unknown): v is string => text(v) && Number.isFinite(Date.parse(v));
const nullableDate = (v: unknown) => v === null || date(v);
const shop = (v: ResourceStore | undefined) => !!v && text(v.id) && !!v.id && text(v.name);
const invalid = () => new Error('Dữ liệu chi tiết không hợp lệ. Vui lòng thử lại.');

export function decodeProductResource(value: unknown): ProductResource {
  const d = value as ProductResource | null;
  const p = d?.product;
  if (!d || !shop(d.store) || !p || ![p.id, p.name, p.sku, p.imageUrl, p.categoryName, p.brandName, p.description].every(text) || !p.id
    || !amount(p.basePrice) || !(p.salePrice === null || amount(p.salePrice)) || ![p.stockQuantity, p.reservedQuantity, p.availableStock, p.variantCount].every(count)
    || !Number.isInteger(p.status) || typeof p.isDeleted !== 'boolean' || !date(p.createdAt) || !date(p.updatedAt) || !text(d.description)
    || !Array.isArray(d.images) || d.images.length > 20 || !d.images.every(text)
    || !Array.isArray(d.variants) || d.variants.length > 200 || !d.variants.every(v => v && [v.id, v.name, v.sku].every(text) && amount(v.price) && (v.salePrice === null || amount(v.salePrice)) && [v.stock, v.reserved, v.available].every(count) && typeof v.active === 'boolean')
    || !Array.isArray(d.specifications) || !d.specifications.every(g => g && text(g.name) && Array.isArray(g.items) && g.items.every(i => i && text(i.key) && text(i.label) && (i.unit === null || text(i.unit)) && i.value !== undefined))
    || ![d.shippingWeightGrams, d.shippingLengthCm, d.shippingWidthCm, d.shippingHeightCm].every(v => v === null || count(v))) throw invalid();
  return { ...d, id: p.id };
}

export function decodeOrderDetails(value: unknown): OrderDetails {
  const d = value as OrderDetails | null;
  if (!d || !d.id || ![d.id, d.code, d.status, d.paymentStatus, d.paymentMethod, d.recipientName, d.recipientPhone, d.shippingAddress, d.note].every(text)
    || !date(d.createdAt) || ![d.confirmedAt, d.completedAt, d.cancelledAt, d.paidAt].every(nullableDate)
    || ![d.subtotal, d.discount, d.totalAmount].every(amount) || !count(d.itemCount)
    || !Array.isArray(d.items) || d.items.length > 200 || d.items.length > d.itemCount || !d.items.every(i => i && [i.id, i.productId, i.name, i.sku, i.variantName, i.imageUrl].every(text) && count(i.quantity) && i.quantity >= 1 && [i.unitPrice, i.discount, i.total].every(amount))
    || !Array.isArray(d.shipments) || d.shipments.length > 50 || !d.shipments.every(s => s && [s.id, s.carrier, s.trackingCode, s.status].every(text) && nullableDate(s.shippedAt) && nullableDate(s.deliveredAt))
    || !Array.isArray(d.history) || d.history.length > 200 || !d.history.every(h => h && [h.oldStatus, h.newStatus, h.note].every(text) && date(h.createdAt))) throw invalid();
  return d;
}

export function decodeOrderResource(value: unknown): OrderResource {
  decodeOrderDetails(value);
  const d = value as OrderResource;
  if (!shop(d.store)) throw invalid();
  return d;
}
export function decodeUserOrderResource(value: unknown): UserOrderResource {
  decodeOrderDetails(value);
  const d = value as UserOrderResource;
  if (!text(d.userId) || !d.userId || !text(d.userName) || !amount(d.shippingFee) || !amount(d.shippingDiscount)) throw invalid();
  return d;
}
