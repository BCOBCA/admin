import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSupportContent, supportQuery, initialSupportFilters, decodeSupportPage, feedbackCode, replyError } from '../src/features/support.ts';

test('support content separates current user illustration links and uploaded files', () => {
  const value = 'Không đặt được hàng\n\nLiên kết minh họa: https://example.test/order/123\n\nTệp đính kèm: loi.png\nhttps://example.test/uploads/loi.png';
  const parsed = parseSupportContent(value);
  assert.equal(parsed.message, 'Không đặt được hàng');
  assert.equal(parsed.links[0], 'https://example.test/order/123');
  assert.equal(parsed.attachments[0].name, 'loi.png');
  assert.equal(parsed.attachments[0].image, true);
  assert.equal(parseSupportContent('Mô tả\n\nLiên kết minh họa: https://user:pass@example.test').links.length, 0);
  assert.equal(parseSupportContent('Mô tả\n\nLiên kết minh họa: javascript:alert(1)').links.length, 0);
});
test('support filters encode user searches and only send date bounds when chosen', () => {
  const params = new URLSearchParams(supportQuery({ ...initialSupportFilters, search: '#HT-ab & lỗi', subject: 'Đơn hàng và thanh toán', status: 'OPEN', page: 2 }, null));
  assert.equal(params.get('search'), '#HT-ab & lỗi');
  assert.equal(params.has('from'), false);
  assert.equal(params.get('page'), '2');
  assert.equal(new URLSearchParams(supportQuery(initialSupportFilters, { from: '2026-01-01', to: '2026-01-02' })).get('to'), '2026-01-02');
});
test('support response validates rows, count consistency and page bounds', () => {
  const valid = { items: [{ id: '12345678-1234', subject: 'Vấn đề khác', content: 'Lỗi', status: 'OPEN', adminResponse: '', createdAt: '2026-01-01T00:00:00Z' }], page: 1, pageSize: 10, totalItems: 1, summary: { total: 1, open: 1, resolved: 0 }, subjects: ['Vấn đề khác'] };
  assert.equal(decodeSupportPage(valid).items.length, 1);
  for (const patch of [{ page: 2 }, { summary: { total: 1, open: 0, resolved: 0 } }, { items: [{ ...valid.items[0], status: 'unknown' }] }, { subjects: [null] }]) assert.throws(() => decodeSupportPage({ ...valid, ...patch }));
  assert.equal(feedbackCode(valid.items[0].id), '#HT-12345678');
});
test('admin replies reject whitespace and excessive length and permit existing text replies', () => {
  assert.ok(replyError('   '));
  assert.ok(replyError('a'.repeat(10001)));
  assert.equal(replyError('Đã kiểm tra và hỗ trợ.'), '');
});
