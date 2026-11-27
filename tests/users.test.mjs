import { decodeUserOrderResource } from '../src/features/storeResources.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { userQuery, initialUserFilters, userDetailQuery, initialUserPages, decodeUserPage, decodeUserSummary, decodeUserDetail, userOrderList } from '../src/features/users.ts';

const date = '2026-11-27T03:00:00Z';
const user = { id: 'user-1', fullName: 'Nguyễn Minh Anh', nickname: 'Anh', avatarUrl: '', email: 'anh@example.test', phone: '0912345678', role: 'Customer', active: true, emailVerified: true, phoneVerified: false, createdAt: date, updatedAt: date, lastLoginAt: null };
const page = items => ({ items, page: 1, pageSize: 10, totalItems: items.length });

test('purchased orders map full totals and recipient into shared shop list', () => {
  const order = { id: 'o', code: 'BCA-1', status: 'COMPLETED', paymentStatus: 'PAID', paymentMethod: 'COD', recipientName: 'Recipient', recipientPhone: '0912345678', totalAmount: 38000, quantity: 3, itemCount: 2, productName: 'Clip', imageUrl: '', createdAt: date };
  const list = userOrderList([order]);
  assert.equal(list.orders[0].id, 'o'); assert.equal(list.orderDetails[0].totalAmount, 38000);
  assert.equal(list.orderDetails[0].recipientName, 'Recipient'); assert.equal(list.orderDetails[0].firstItem.name, 'Clip');
  const resource = { userId: user.id, userName: user.fullName, id: 'o', code: 'BCA-1', status: 'COMPLETED', paymentStatus: 'PAID', paymentMethod: 'COD', recipientName: 'Recipient', recipientPhone: '0912345678', shippingAddress: 'Address', note: '', createdAt: date, confirmedAt: null, completedAt: date, cancelledAt: null, paidAt: date, subtotal: 30000, discount: 2000, shippingFee: 15000, shippingDiscount: 5000, totalAmount: 38000, itemCount: 0, items: [], shipments: [], history: [] };
  assert.equal(decodeUserOrderResource(resource).shippingFee, 15000);
  assert.throws(() => decodeUserOrderResource({ ...resource, userId: '' }));
  assert.throws(() => decodeUserOrderResource({ ...resource, shippingFee: -1 }));
  assert.throws(() => decodeUserOrderResource({ ...resource, items: [{ id: 'bad' }] }));
});

test('user filters and independent detail paging encode safely', () => {
  const query = new URLSearchParams(userQuery({ ...initialUserFilters, search: 'Minh & +84', page: 2, status: 'locked' }));
  assert.equal(query.get('search'), 'Minh & +84'); assert.equal(query.get('page'), '2'); assert.equal(query.get('pageSize'), '8');
  const detail = new URLSearchParams(userDetailQuery({ ...initialUserPages, orders: 3, reviews: 2 }));
  assert.equal(detail.get('ordersPage'), '3'); assert.equal(detail.get('reviewsPage'), '2'); assert.equal(detail.get('historyPage'), '1');
});

test('user summary and pages reject fabricated or protected account data', () => {
  assert.equal(decodeUserSummary({ total: 3, active: 2, locked: 1, verified: 1 }).total, 3);
  assert.throws(() => decodeUserSummary({ total: 3, active: 3, locked: 1, verified: 1 }));
  assert.throws(() => decodeUserSummary({ total: 3, active: 2, locked: 1, verified: 4 }));
  assert.equal(decodeUserPage(page([user])).items[0].fullName, user.fullName);
  assert.throws(() => decodeUserPage(page([{ ...user, role: 'Admin' }])));
  assert.throws(() => decodeUserPage(page([{ ...user, active: 'true' }])));
  assert.throws(() => decodeUserPage({ ...page([user]), page: 0 }));
  assert.throws(() => decodeUserPage({ ...page([]), page: 2 }));
});

test('user details keep real purchases, shops, hidden reviews and audit reasons', () => {
  const detail = { user, dateOfBirth: '1995-05-10', referralCode: 'ANH', stats: { orders: 1, completedValue: 59000, stores: 1, reviews: 1 },
    orders: page([{ recipientName: 'Recipient', recipientPhone: '', paymentMethod: 'COD', itemCount: 1, id: 'o', code: 'BCA-01', status: 'COMPLETED', paymentStatus: 'PAID', totalAmount: 59000, quantity: 2, itemCount: 1, recipientName: 'Recipient', recipientPhone: '0912345678', paymentMethod: 'COD', productName: 'Product', imageUrl: '', createdAt: date }]),
    stores: page([{ id: 's', name: 'Shop', slug: 'shop', logoUrl: '', active: false, verified: false, createdAt: date }]),
    reviews: page([{ id: 'r', productName: 'Product', storeName: 'Shop', rating: 5, content: 'Review', visible: false, replyContent: 'Response', createdAt: date }]),
    history: page([{ id: 'h', action: 'SUSPEND_ACCOUNT', reason: 'Reason', actorName: 'Admin', createdAt: date }]) };
  assert.equal(decodeUserDetail(detail).reviews.items[0].visible, false);
  assert.equal(decodeUserDetail(detail).history.items[0].reason, 'Reason');
  for (const patch of [{ dateOfBirth: '1995-02-30' }, { stats: { ...detail.stats, orders: 2 } }, { reviews: page([{ ...detail.reviews.items[0], rating: 6 }]) }, { user: { ...user, updatedAt: 'invalid' } }]) assert.throws(() => decodeUserDetail({ ...detail, ...patch }));
});
