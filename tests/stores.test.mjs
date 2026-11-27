import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeStoreDocument } from '../src/features/storeDocuments.ts';
import { orderStatusInfo, paymentStatusLabel, paymentMethodLabel, orderTime } from '../src/features/storeOrders.ts';

test('order list localizes statuses and shows Vietnam date/time without inventing unknown values', () => {
  assert.deepEqual(orderStatusInfo('CANCELLED'), { label: 'Đã hủy', tone: 'danger' });
  assert.equal(orderStatusInfo('SHIPPING').label, 'Đang giao');
  assert.equal(orderStatusInfo('COMPLETED').tone, 'success');
  assert.equal(orderStatusInfo('CUSTOM_STATUS').label, 'CUSTOM_STATUS');
  assert.equal(paymentStatusLabel('PAID'), 'Đã thanh toán');
  assert.equal(paymentStatusLabel('REFUNDED'), 'Đã hoàn tiền');
  assert.equal(paymentStatusLabel(''), '—');
  assert.equal(paymentMethodLabel('COD'), 'Tiền mặt · COD');
  assert.equal(paymentMethodLabel('CUSTOM_METHOD'), 'CUSTOM_METHOD');
  assert.equal(orderTime('2026-11-23T18:04:00Z'), '01:04 24/11/2026');
});

test('private verification documents accept only bounded image/PDF payloads', () => {
  for (const contentType of ['image/png', 'image/jpeg', 'application/pdf']) {
    const file = { fileName: 'document', contentType, content: 'AQID' };
    assert.deepEqual(decodeStoreDocument(file), file);
  }
  for (const value of [null, {}, { fileName: 'x', contentType: 'text/html', content: 'AQID' },
    { fileName: 'x', contentType: 'image/png', content: '' },
    { fileName: 'x', contentType: 'image/png', content: 'https://private.example.test/file' },
    { fileName: 'x', contentType: 'image/png', content: 'A'.repeat(14000001) }]) {
    assert.throws(() => decodeStoreDocument(value));
  }
});
import { initialFilters, storeQuery, storeSlug, validateStore, decodeStoreSummary, decodeStorePage, decodeStoreDetail, storeActivityActions, storeReviews, formatReviewTime, storeDetailQuery } from '../src/features/stores.ts';

test('detail queries preserve independent pages and the order period', () => {
  const query = new URLSearchParams(storeDetailQuery(30, { products: 3, orders: 1, reviews: 4, history: 2 }));
  assert.equal(query.get('days'), '30');
  assert.equal(query.get('productsPage'), '3');
  assert.equal(query.get('ordersPage'), '1');
  assert.equal(query.get('reviewsPage'), '4');
  assert.equal(query.get('historyPage'), '2');
  assert.equal(query.get('pageSize'), '10');
  const dated = new URLSearchParams(storeDetailQuery(7, { products: 3, orders: 2, reviews: 4, history: 2 }, { from: '2026-11-21', to: '2026-11-27' }));
  assert.equal(dated.get('ordersFrom'), '2026-11-21');
  assert.equal(dated.get('ordersTo'), '2026-11-27');
  assert.equal(dated.get('ordersPage'), '2');
  assert.equal(dated.get('productsPage'), '3');
  assert.equal(query.has('ordersFrom'), false);
});
test('deep links preserve status and queries encode search safely', () => {
  const filters = initialFilters('pending'); assert.equal(filters.status, 'pending');
  assert.equal(initialFilters('unexpected').status, 'all');
  const query = new URLSearchParams(storeQuery({ ...filters, search: 'Cửa hàng & +84', page: 2 }));
  assert.equal(query.get('search'), 'Cửa hàng & +84'); assert.equal(query.get('page'), '2'); assert.equal(query.get('pageSize'), '8');
});
test('create/edit form validates Vietnamese names and stable slugs', () => {
  assert.equal(storeSlug('Điện tử & Đồ gia dụng'), 'dien-tu-do-gia-dung');
  const input = { name: 'Cửa hàng mới', slug: 'cua-hang-moi', email: '', phone: '', description: '' };
  assert.equal(validateStore(input), '');
  for (const patch of [{ name: '' }, { slug: 'Bad / path' }, { email: 'invalid' }, { phone: '<script>' }, { description: 'x'.repeat(5001) }]) assert.ok(validateStore({ ...input, ...patch }));
});
test('malformed payloads do not invent store counts or sensitive details', () => {
  assert.throws(() => decodeStoreSummary({ total: 10, pending: 1, active: 10, inactive: 0, growth: null }));
  assert.deepEqual(decodeStoreSummary({ total: 0, pending: 0, active: 0, inactive: 0, growth: null }).total, 0);
  assert.throws(() => decodeStorePage({ items: [{}], totalItems: 1, page: 1, pageSize: 8 }));
  assert.throws(() => decodeStoreDetail(null));
});

test('decodes the backend PageResult totalItems contract for populated and empty pages', () => {
  const store = { id: 'store-1', name: 'Store', slug: 'store', logoUrl: '', ownerName: 'Owner', email: '', phone: '', createdAt: '2026-11-26T00:00:00Z', updatedAt: '2026-11-26T00:00:00Z', status: 'active', isVerified: false, active: true };
  // ASP.NET PageResult<T>: Items, Page, PageSize, TotalItems, TotalPages.
  const result = decodeStorePage({ items: [store], page: 1, pageSize: 8, totalItems: 11, totalPages: 2 });
  assert.equal(result.items.length, 1);
  assert.equal(result.totalItems, 11);
  assert.equal(Math.ceil(result.totalItems / result.pageSize), 2);
  assert.equal(decodeStorePage({ items: [], page: 1, pageSize: 8, totalItems: 0, totalPages: 0 }).totalItems, 0);
  assert.throws(() => decodeStorePage({ items: [store], page: 1, pageSize: 8, totalCount: 11 }));
});

test('selling toggle and owner suspension remain independent', () => {
  const selling = { active: true, ownerSuspended: false, canSuspendOwner: true };
  assert.deepEqual(storeActivityActions(selling), { reopen: false, sellingDisabled: false, suspendDisabled: false });
  assert.deepEqual(storeActivityActions({ ...selling, active: false }), { reopen: true, sellingDisabled: false, suspendDisabled: false });
  assert.deepEqual(storeActivityActions({ ...selling, active: false, ownerSuspended: true, canSuspendOwner: false }), { reopen: true, sellingDisabled: true, suspendDisabled: true });
  assert.equal(storeActivityActions({ active: true, canSuspendOwner: false }).suspendDisabled, true);
  assert.equal(storeActivityActions({ active: true }).suspendDisabled, true);
});

test('review cards retain nickname, stars, content and optional store reply', () => {
  const review = { id: 'review-1', displayName: 'Kai', rating: 1, content: 'Review content', createdAt: '2026-11-23T03:04:00Z', reply: { content: 'Store response', storeName: 'Shop', updatedAt: '2026-11-23T03:08:00Z' } };
  assert.deepEqual(storeReviews({ reviewDetails: [review], reviews: [] }), [review]);
  assert.equal(formatReviewTime(review.createdAt), '10:04 23/11/26');
  assert.equal(formatReviewTime(review.reply.updatedAt), '10:08 23/11/26');
  assert.equal(formatReviewTime('2026-11-23T18:04:00Z'), '01:04 24/11/26');
  assert.equal(storeReviews({ reviewDetails: [], reviews: [{ id: 'legacy', title: 'old', subtitle: '', value: 5, createdAt: null }] }).length, 0);
  assert.deepEqual(storeReviews({ reviews: [{ id: 'legacy', title: 'old', subtitle: '', value: 5, createdAt: null }] })[0], { id: 'legacy', displayName: 'Khách hàng', rating: 5, content: 'old', createdAt: null, reply: null });
});

test('review metadata is validated without rejecting legacy detail responses', () => {
  const detail = { store: { id: 'store', name: 'Shop', slug: 'shop', logoUrl: '', ownerName: 'Owner', email: '', phone: '', createdAt: '2026-11-23T00:00:00Z', updatedAt: '2026-11-23T00:00:00Z', status: 'active', active: true, isVerified: false }, description: '', categories: '', stats: { products: 0, orders: 0, sales: 0, rating: null, reviews: 0 }, verification: null, products: [], orders: [], reviews: [], history: [] };
  assert.equal(decodeStoreDetail(detail).reviewDetails, undefined);
  assert.equal(decodeStoreDetail(detail).orderDetails, undefined);
  const order = { id: 'o', code: 'BCA-001', status: 'SHIPPING', paymentStatus: 'PAID', paymentMethod: 'COD', recipientName: 'Recipient', recipientPhone: '0912345678', totalAmount: 40000, itemCount: 2, quantity: 3, createdAt: '2026-11-23T00:00:00Z', firstItem: { productId: 'p', name: 'Hair clip', imageUrl: 'https://example.test/p.jpg', quantity: 1 } };
  const withOrder = { ...detail, orders: [{ id: 'o', title: 'BCA-001', subtitle: 'SHIPPING', value: 40000, createdAt: order.createdAt }], orderDetails: [order] };
  assert.deepEqual(decodeStoreDetail(withOrder).orderDetails, [order]);
  assert.equal(decodeStoreDetail({ ...withOrder, orderDetails: [{ ...order, firstItem: null, itemCount: 0, quantity: 0, paymentMethod: '' }] }).orderDetails[0].firstItem, null);
  for (const patch of [{ quantity: -1 }, { itemCount: 1.5 }, { totalAmount: NaN }, { recipientPhone: null }, { id: 'other-shop' }, { firstItem: { ...order.firstItem, quantity: 0 } }, { createdAt: 'invalid' }]) {
    assert.throws(() => decodeStoreDetail({ ...withOrder, orderDetails: [{ ...order, ...patch }] }));
  }
  assert.equal(decodeStoreDetail(detail).productDetails, undefined);
  const product = { id: 'p', name: 'Hair clip', sku: 'CLIP-01', imageUrl: 'https://example.test/p.jpg', categoryName: 'Accessories', brandName: 'Brand', description: 'Product description', basePrice: 25000, salePrice: 19000, stockQuantity: 20, reservedQuantity: 3, availableStock: 17, variantCount: 2, status: 1, isDeleted: false, createdAt: '2026-11-23T00:00:00Z', updatedAt: '2026-11-24T00:00:00Z' };
  const withProduct = { ...detail, products: [{ id: 'p', title: product.name, subtitle: '', value: 19000, createdAt: product.createdAt }], productDetails: [product] };
  assert.deepEqual(decodeStoreDetail(withProduct).productDetails, [product]);
  assert.equal(decodeStoreDetail({ ...withProduct, productDetails: [{ ...product, imageUrl: '' }] }).productDetails[0].imageUrl, '');
  for (const patch of [{ stockQuantity: -1 }, { availableStock: 1.5 }, { salePrice: -1 }, { basePrice: NaN }, { imageUrl: null }, { description: 'x'.repeat(501) }, { updatedAt: 'invalid' }, { isDeleted: 'true' }, { id: 'other-page' }]) {
    assert.throws(() => decodeStoreDetail({ ...withProduct, productDetails: [{ ...product, ...patch }] }));
  }
  const page = { page: 1, pageSize: 10, totalItems: 0 };
  const pagination = { products: page, orders: page, reviews: page, history: page };
  assert.deepEqual(decodeStoreDetail({ ...detail, pagination }).pagination, pagination);
  for (const patch of [{ page: 0 }, { totalItems: -1 }, { pageSize: 21 }, { page: 2 }]) {
    assert.throws(() => decodeStoreDetail({ ...detail, pagination: { ...pagination, products: { ...page, ...patch } } }));
  }
  const review = { id: 'r', displayName: 'Kai', rating: 5, content: 'Good', createdAt: '2026-11-23T03:00:00Z', reply: null };
  assert.equal(decodeStoreDetail({ ...detail, reviewDetails: [review] }).reviewDetails[0].displayName, 'Kai');
  for (const patch of [{ rating: 0 }, { rating: 6 }, { reply: { content: 'Thanks', storeName: 'Shop', updatedAt: 'invalid' } }]) assert.throws(() => decodeStoreDetail({ ...detail, reviewDetails: [{ ...review, ...patch }] }));
});
