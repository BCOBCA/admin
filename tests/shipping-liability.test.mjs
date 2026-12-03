import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readShippingDetail, vietnamInputToInstant, vietnamDateTimeInput, shippingCommandId } from '../src/features/shipping-liability.ts';

function fee(){return {id:'fee',shipmentId:'shipment',orderId:'order',kind:'OUTBOUND',reference:'invoice',asOf:'2026-12-02T10:00:00Z',actualConfirmed:true,amount:30000,estimatedAmount:30000,platformCost:10000,shopLiability:0,customerLiability:20000,unassignedLiability:0,carrierLiability:0,paid:30000,offset:0,carrierPayable:0,carrierRefundReceivable:0,shopRecovered:0,shopDebt:0,customerDeductionReserved:0,customerRecovered:0,customerRemaining:20000,customerRefundDue:0,originalCustomerShippingPaid:20000,originalShippingRefundReserved:0,originalShippingRefundPaid:0,history:[],cases:[]};}
test('shipping allocation is conserved separately from cash and known or unknown debt',()=>{
  assert.equal(readShippingDetail(fee()).amount,30000);
  assert.equal(readShippingDetail({...fee(),shopDebt:null}).shopDebt,null);
  assert.throws(()=>readShippingDetail({...fee(),platformCost:30000}));
  assert.throws(()=>readShippingDetail({...fee(),paid:'30000'}));
  assert.throws(()=>readShippingDetail({...fee(),customerRefundDue:NaN}));
  assert.throws(()=>readShippingDetail({...fee(),history:[{amount:30000}]}));
});
test('Vietnam accounting time preserves month boundary and rejects invalid calendar dates',()=>{
  assert.equal(vietnamDateTimeInput(new Date('2026-11-30T17:00:00Z')),'2026-12-01T00:00');
  assert.equal(vietnamInputToInstant('2026-12-01T00:00'),'2026-11-30T17:00:00.000Z');
  assert.throws(()=>vietnamInputToInstant('2026-02-30T08:00'));
  assert.throws(()=>vietnamInputToInstant('2026-12-02'));
});
test('financial commands get stable-capable distinct UUID identities',()=>{
  const first=shippingCommandId(),second=shippingCommandId();
  assert.match(first,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.notEqual(first,second);
});
