import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyShippingConclusion, shippingConclusionBody, readShippingConclusion } from '../src/features/shipping-conclusion.ts';

test('case conclusion reuses case evidence and contains no manually entered financial amounts',()=>{
  const body=shippingConclusionBody({...emptyShippingConclusion(),cause:'SHOP_FAULT'},'case-1');
  assert.deepEqual(body,{cause:'SHOP_FAULT',evidenceReference:'CASE:case-1',customerPolicy:null});
  assert.equal(shippingConclusionBody({...emptyShippingConclusion(),cause:'SUCCESS'},'case-1').cause,'SUCCESS');
  assert.throws(()=>shippingConclusionBody({...emptyShippingConclusion(),cause:'ARBITRARY'},'case-1'));
  assert.throws(()=>shippingConclusionBody({...emptyShippingConclusion(),evidence:'x'.repeat(151)},'case-1'));
});

test('customer return costs require disclosed policy and valid Vietnam timestamps',()=>{
  const draft={...emptyShippingConclusion(),cause:'CUSTOMER_CHANGE_AFTER_DELIVERY'};
  assert.throws(()=>shippingConclusionBody(draft,'case-1'));
  const valid={...draft,version:'v1',publication:'terms-v1',publishedAt:'2026-11-01T08:00',disclosure:'checkout-proof',disclosedAt:'2026-11-02T08:00'};
  const body=shippingConclusionBody(valid,'case-1');
  assert.equal(body.customerPolicy.publishedAt,'2026-11-01T01:00:00.000Z');
  assert.equal(body.customerPolicy.disclosedAt,'2026-11-02T01:00:00.000Z');
  assert.throws(()=>shippingConclusionBody({...valid,disclosedAt:'2026-10-31T08:00'},'case-1'));
  assert.throws(()=>shippingConclusionBody({...valid,publishedAt:'2026-02-30T08:00'},'case-1'));
});

test('existing conclusion is read without inventing a decision for legacy cases',()=>{
  assert.equal(readShippingConclusion(null),null);
  const value={id:'source-1',cause:'SHOP_FAULT',evidenceReference:'CASE:case-1',concludedAt:'2026-12-03T03:00:00Z'};
  assert.deepEqual(readShippingConclusion(value),value);
  assert.throws(()=>readShippingConclusion({...value,concludedAt:'bad-date'}));
  assert.throws(()=>readShippingConclusion({cause:'SHOP_FAULT'}));
});
