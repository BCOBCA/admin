import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readVoucherSearch, voucherSearchPath } from '../src/features/referral-voucher-search.ts';
import { voucherStatusLabels } from '../src/features/vouchers.ts';

test('voucher search uses bounded server pages and preserves special characters', () => {
  const url = new URL(voucherSearchPath(' Giảm 50% & quà ',2),'https://test.local');
  assert.equal(url.pathname,'/admin/referral-reward-templates/search');
  assert.equal(url.searchParams.get('search'),'Giảm 50% & quà');
  assert.equal(url.searchParams.get('page'),'2'); assert.equal(url.searchParams.get('pageSize'),'20');
  assert.equal(url.searchParams.get('privateOnly'),'true');
  assert.equal(new URL(voucherSearchPath('',-1,false),'https://test.local').searchParams.get('page'),'1');
});
test('voucher search rejects unbounded or malformed catalog responses', () => {
  const row = { id: 'v1',code: 'CODE',name: 'Voucher',value: 20000,minOrderAmount: 0 };
  const page = { items: [row],page: 1,pageSize: 20,totalItems: 1,totalPages: 1 };
  assert.equal(readVoucherSearch(page).items[0].id,'v1');
  assert.throws(() => readVoucherSearch({ ...page,pageSize: 1000 }));
  assert.throws(() => readVoucherSearch({ ...page,items: [{ ...row,value: '20000' }] }));
  assert.equal(voucherStatusLabels.REFERRAL_TEMPLATE,'Mẫu thưởng riêng');
});
