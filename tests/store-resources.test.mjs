import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeProductResource, decodeOrderResource } from '../src/features/storeResources.ts';

const date = '2026-11-23T03:00:00Z';
const store = { id: 's', name: 'Shop' };
const product = { id: 'p', name: 'Product', sku: 'SKU', imageUrl: '', categoryName: 'Accessories', brandName: 'Brand', description: 'Preview', basePrice: 25000, salePrice: 19000, stockQuantity: 20, reservedQuantity: 3, availableStock: 17, variantCount: 1, status: 1, isDeleted: false, createdAt: date, updatedAt: date };
const productResource = { store, product, description: 'Full description', images: ['https://example.test/p.png'], variants: [{ id: 'v', name: 'Blue', sku: 'SKU-B', price: 25000, salePrice: 19000, stock: 20, reserved: 3, available: 17, active: true }], specifications: [{ name: 'General', items: [{ key: 'material', label: 'Material', value: 'Plastic', unit: null }] }], shippingWeightGrams: 100, shippingLengthCm: null, shippingWidthCm: null, shippingHeightCm: null };
const orderResource = { store, id: 'o', code: 'BCA-001', status: 'SHIPPING', paymentStatus: 'PAID', paymentMethod: 'COD', recipientName: 'Recipient', recipientPhone: '0912345678', shippingAddress: 'Address', note: 'Note', createdAt: date, confirmedAt: date, completedAt: null, cancelledAt: null, paidAt: date, subtotal: 45000, discount: 5000, totalAmount: 40000, itemCount: 1, items: [{ id: 'i', productId: 'p', name: 'Product', sku: 'SKU', variantName: 'Blue', imageUrl: '', quantity: 2, unitPrice: 25000, discount: 5000, total: 45000 }], shipments: [{ id: 'ship', carrier: 'GHN', trackingCode: 'TRACK', status: 'SHIPPING', shippedAt: date, deliveredAt: null }], history: [{ oldStatus: 'PENDING', newStatus: 'SHIPPING', note: 'Note', createdAt: date }] };

test('product read-only resource retains full content, gallery and inactive variants', () => {
  assert.equal(decodeProductResource(productResource).id, 'p');
  assert.equal(decodeProductResource({ ...productResource, variants: [{ ...productResource.variants[0], active: false }] }).variants[0].active, false);
  for (const patch of [{ product: { ...product, salePrice: -1 } }, { images: Array(21).fill('x') }, { variants: [{ ...productResource.variants[0], stock: -1 }] }, { specifications: [{}] }, { shippingWeightGrams: '100' }]) assert.throws(() => decodeProductResource({ ...productResource, ...patch }));
});
test('order read-only resource validates scoped totals, lines and lifecycle metadata', () => {
  assert.equal(decodeOrderResource(orderResource).totalAmount, 40000);
  assert.equal(decodeOrderResource(orderResource).items[0].quantity, 2);
  for (const patch of [{ items: [{ ...orderResource.items[0], quantity: 0 }] }, { totalAmount: NaN }, { itemCount: 0 }, { history: [{ ...orderResource.history[0], createdAt: 'bad' }] }, { shipments: [{ ...orderResource.shipments[0], deliveredAt: 'bad' }] }, { recipientPhone: null }]) assert.throws(() => decodeOrderResource({ ...orderResource, ...patch }));
  assert.throws(() => decodeOrderResource(null));
});
