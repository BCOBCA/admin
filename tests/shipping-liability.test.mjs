import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readShippingDetail, vietnamInputToInstant, vietnamDateTimeInput, shippingCommandId, shippingWorkflowActions, shippingCauseReason, shippingCasesFor, shippingAttemptRejected, shippingDeductionLimit } from '../src/features/shipping-liability.ts';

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

const workflow={orderCode:'BCA-TEST',trackingCode:'GHN-TEST',shipmentStatus:'delivered',orderStatus:'COMPLETED',deliveredAt:'2026-12-02T10:00:00Z',customerPaymentVerified:true,hasActiveAfterSales:false};
test('pending quotes guide automatic sync and block allocation or customer deductions',()=>{
  const data={...fee(),actualConfirmed:false,amount:0,platformCost:0,customerLiability:0,workflow};
  const actions=shippingWorkflowActions(data);
  assert.match(actions.find(a=>a.mode==='liability').blockedReason,/phí GHN thực tế/);
  assert.equal(actions.find(a=>a.mode==='invoice-adjustments').title,'Nhập phí từ chứng từ GHN');
  assert.equal(actions.find(a=>a.mode==='invoice-adjustments').blockedReason,'');
  assert.ok(actions.find(a=>a.mode==='customer-deduction').blockedReason);
});
test('successful allocation requires completed delivery and verified customer payment',()=>{
  assert.equal(shippingCauseReason({...fee(),workflow},'SUCCESS'),'');
  assert.match(shippingCauseReason({...fee(),workflow:{...workflow,deliveredAt:null,shipmentStatus:'ready_to_pick',orderStatus:'CONFIRMED'}},'SUCCESS'),/giao thành công/);
  assert.match(shippingCauseReason({...fee(),workflow:{...workflow,customerPaymentVerified:false}},'SUCCESS'),/thanh toán/);
  assert.match(shippingCauseReason({...fee(),workflow:{...workflow,hasActiveAfterSales:true}},'SUCCESS'),/khiếu nại|trả hàng/);
  assert.ok(shippingCauseReason(fee(),'SUCCESS'));
});
test('case requirements are contextual and failure causes match carrier outcome',()=>{
  const data={...fee(),workflow};
  assert.match(shippingCauseReason(data,'SHOP_FAULT'),/hồ sơ/);
  assert.equal(shippingCasesFor(data,'liability','SUCCESS').length,0);
  assert.ok(shippingCauseReason(data,'CUSTOMER_REFUSAL'));
  assert.equal(shippingCauseReason({...data,workflow:{...workflow,deliveredAt:null,shipmentStatus:'returned'}},'CUSTOMER_REFUSAL'),'');
  assert.ok(shippingCauseReason(data,'CUSTOMER_CHANGE_AFTER_DELIVERY'));
});
test('return fee deductions require actual customer return, received goods and approved refund',()=>{
  const c={id:'r',type:'REFUND',description:'Return',status:'APPROVED',mode:'RETURN_REFUND',createdAt:'2026-12-02T10:00:00Z',refundAmount:100000,customerRefundAmount:100000,returnReceived:true};
  const data={...fee(),kind:'CUSTOMER_RETURN',workflow,cases:[c],history:[{id:'decision',kind:'LIABILITY',cause:'CUSTOMER_CHANGE_AFTER_DELIVERY',caseType:'REFUND',caseId:'r'}]};
  assert.equal(shippingWorkflowActions(data).find(a=>a.mode==='customer-deduction').blockedReason,'');
  assert.ok(shippingWorkflowActions({...data,cases:[{...c,returnReceived:false}]}).find(a=>a.mode==='customer-deduction').blockedReason);
  assert.ok(shippingWorkflowActions({...data,kind:'OUTBOUND'}).find(a=>a.mode==='customer-deduction').blockedReason);
  assert.ok(shippingWorkflowActions({...data,history:[]}).find(a=>a.mode==='customer-deduction').blockedReason);
  assert.ok(shippingWorkflowActions(data).find(a=>a.mode==='customer-deduction-release').blockedReason);
});
test('timeout and uncertain server responses retain the original financial command identity',()=>{
  assert.equal(shippingAttemptRejected(408),false);
  assert.equal(shippingAttemptRejected(503),false);
  assert.equal(shippingAttemptRejected(0),false);
  assert.equal(shippingAttemptRejected(400),true);
  assert.equal(shippingAttemptRejected(409),true);
});
test('reserved return deductions can be released after responsibility changes and amounts stay capped',()=>{
  const c={id:'r',type:'REFUND',description:'Return',status:'APPROVED',mode:'RETURN_REFUND',createdAt:'2026-12-02T10:00:00Z',refundAmount:100000,customerRefundAmount:5000,returnReceived:true};
  const deduction={id:'d',kind:'CUSTOMER_DEDUCTION',caseType:'REFUND',caseId:'r',customerRecoveryAmount:8000};
  const data={...fee(),kind:'CUSTOMER_RETURN',workflow,cases:[c],customerDeductionReserved:8000,customerRemaining:20000,history:[deduction,{id:'later',kind:'LIABILITY',cause:'SHOP_FAULT'}]};
  assert.equal(shippingWorkflowActions(data).find(a=>a.mode==='customer-deduction-release').blockedReason,'');
  assert.equal(shippingDeductionLimit(data,'customer-deduction-release','r'),8000);
  assert.equal(shippingDeductionLimit(data,'customer-deduction-release','other'),0);
  const customer={...data,history:[deduction,{id:'policy',kind:'LIABILITY',cause:'CUSTOMER_CHANGE_AFTER_DELIVERY',caseType:'REFUND',caseId:'r'}]};
  assert.equal(shippingDeductionLimit(customer,'customer-deduction','r'),5000);
  assert.equal(shippingDeductionLimit({...customer,customerDeductionReserved:20000},'customer-deduction','r'),0);
});
