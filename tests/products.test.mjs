import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialProductFilters, productQuery, priceError, decodeProducts, productCsv, productStatus } from '../src/features/products.ts';

test('product filters encode reserved characters and retain date range and pagination', () => {
  const query = new URLSearchParams(productQuery({ ...initialProductFilters, search: 'Áo & quần', page: 2, minPrice: '10000', storeId: 'shop' }, { from: '2026-11-01', to: '2026-11-28' }));
  assert.equal(query.get('search'), 'Áo & quần');
  assert.equal(query.get('page'), '2');
  assert.equal(query.get('from'), '2026-11-01');
  assert.equal(query.get('storeId'), 'shop');
  assert.equal(query.get('minPrice'), '10000');
  assert.equal(query.has('maxPrice'), false);
});
test('price ranges reject negative, invalid and reversed values', () => {
  for (const pair of [['-1',''], ['abc',''], ['20','10'], ['1.2',''], ['1e3','']]) assert.ok(priceError(...pair));
  assert.equal(priceError('', ''), '');
  assert.equal(priceError('0', '20000'), '');
});
test('product response rejects malformed statistics, pagination and product rows', () => {
  const valid = { items: [], page: 1, pageSize: 10, totalItems: 0, summary: { total: 0, sold: 0, revenue: 0, rating: null }, stores: [], categories: [] };
  assert.deepEqual(decodeProducts(valid), valid);
  for (const patch of [{ summary: { ...valid.summary, revenue: -1 } }, { pageSize: 0 }, { items: [{}] }, { stores: [{ id: 1, name: 'Shop' }] }]) assert.throws(() => decodeProducts({ ...valid, ...patch }));
});
test('export escapes spreadsheet formulas and quotes, and hidden products do not appear as selling', () => {
  const row = { name: '=SUM(1,2)', sku: 'SKU"001', storeName: 'Shop', categoryName: 'Điện tử', price: 100, availableStock: 0, sold: 1, revenue: 100, status: 0 };
  const csv = productCsv([row]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"\'=SUM(1,2)"'));
  assert.ok(csv.includes('"SKU""001"'));
  assert.equal(productStatus(row), 'Tạm ẩn');
  assert.equal(productStatus({ ...row, status: 1 }), 'Hết hàng');
});
