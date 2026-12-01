import { test } from 'node:test';
import assert from 'node:assert/strict';
import { financeQuery, readFinanceOverview, readFinancePage, parseMoneyInput,carrierPaymentLines, readCashSummary, hasFinanceActivity, financeDestination, financeReports, readFinancePortfolio } from '../src/features/finance.ts';
import { readCarrierPeriod,readCodDetail,readFeePayment,qrMatrix,codQrSvg } from '../src/features/carrier-cod.ts';

test('finance trend shows an empty state for zero days but retains payment-only and payout-only activity',()=>{
  const day={date:'2026-12-01',customerPaid:0,cashReceived:0,shopPaid:0,shippingPaid:0,refunded:0};
  assert.equal(hasFinanceActivity([]),false);
  assert.equal(hasFinanceActivity([day]),false);
  assert.equal(hasFinanceActivity([{...day,customerPaid:100000}]),true);
  assert.equal(hasFinanceActivity([{...day,cashReceived:100000}]),true);
  assert.equal(hasFinanceActivity([{...day,cashOutgoing:100000}]),true);
  assert.equal(hasFinanceActivity([{...day,shopPaid:50000}]),true);
});

test('finance alerts open the matching work queue and portfolio keeps stock and flow fields separate',()=>{
  assert.deepEqual(financeDestination('CARRIER_FEES'),{tab:'CARRIER',section:'CARRIER_FEES'});
  assert.deepEqual(financeDestination('SETTLEMENTS'),{tab:'STORES',section:'SETTLEMENTS'});
  assert.deepEqual(financeDestination('PAYMENTS'),{tab:'TRANSACTIONS',section:'PAYMENT_EVENTS'});
  assert.equal(financeReports.length,10);
  const shop={storeId:'shop',storeName:'Shop',logoUrl:'',asOf:'2026-12-01T05:00:00Z',sales:0,shopDiscount:0,platformFee:0,entitlement:0,pending:0,available:156000,frozen:0,reserved:50000,paid:0,debt:0};
  assert.equal(readFinancePortfolio({items:[shop],page:1,pageSize:10,totalItems:1}).items[0].available,156000);
  assert.throws(()=>readFinancePortfolio({items:[{...shop,available:NaN}],page:1,pageSize:10,totalItems:1}));
  assert.throws(()=>readFinancePortfolio({items:[shop],page:1,pageSize:10,totalItems:0}));
});

test('COD period requires all opening, movement and closing figures independently',()=>{
  assert.throws(()=>readCarrierPeriod({openingCod:100}));
  const v={openingCod:100,collectedCod:50,receivedCod:60,legacyCodOffset:0,closingCod:90,openingFees:5,chargedFees:10,paidFees:3,legacyFeeOffset:0,closingFees:12};
  assert.deepEqual(readCarrierPeriod(v),v);assert.throws(()=>readCarrierPeriod({...v,paidFees:NaN}));
});
test('COD QR is encoded locally and export escapes bank details',()=>{
  assert.throws(()=>readCodDetail({status:'CONFIRMED',amount:100}));
  const qr=qrMatrix('000201010212');assert.ok(qr.size>=29);assert.ok(qr.path.startsWith('M'));
  const svg=codQrSvg({qrPayload:'test',code:'COD1',amount:100000,from:'2026-11-01',to:'2026-11-30',bank:{bankName:'A&B <bank>',accountHolder:'<script>',accountNumber:'123'}});
  assert.ok(svg.includes('A&amp;B &lt;bank&gt;'));assert.ok(!svg.includes('<script>'));assert.ok(svg.includes('100.000 VND'));
});

test('finance query sends period separately from paging and encodes filters', () => {
  const q = new URLSearchParams(financeQuery({from:'2026-11-01',to:'2026-11-28'},3,'A&B','PAID','shop-id'));
  assert.equal(q.get('from'),'2026-11-01');assert.equal(q.get('to'),'2026-11-28');assert.equal(q.get('page'),'3');assert.equal(q.get('search'),'A&B');assert.equal(q.get('storeId'),'shop-id');
});
test('actual cash filters are shared by rows, totals and export; totals must reconcile',()=>{
  const query=new URLSearchParams(financeQuery({from:'2026-01-01',to:'2026-11-30'},2,'bank','ALL','',{direction:'OUT',transactionType:'AFFILIATE_PAID',paymentMethod:'BANK_TRANSFER'}));
  assert.equal(query.get('direction'),'OUT');assert.equal(query.get('transactionType'),'AFFILIATE_PAID');assert.equal(query.get('paymentMethod'),'BANK_TRANSFER');
  assert.deepEqual(readCashSummary({incoming:100000,outgoing:79000,net:21000,count:4}),{incoming:100000,outgoing:79000,net:21000,count:4});
  for(const bad of [{incoming:100,outgoing:50,net:60,count:2},{incoming:-1,outgoing:0,net:-1,count:1},{incoming:0,outgoing:0,net:0,count:1.5},{}])assert.throws(()=>readCashSummary(bad));
});
test('untrusted financial data cannot become misleading zero balances', () => {
  assert.throws(()=>readFinanceOverview({period:{customerPaid:100},balances:{}}));
  assert.throws(()=>readFinancePage({items:[{}],page:1,pageSize:10,totalItems:1}));
  assert.equal(readFinancePage({items:[],page:1,pageSize:10,totalItems:0}).items.length,0);
});
test('amount inputs reject negatives, invalid precision and formatting', () => {
  assert.equal(parseMoneyInput('100000.50'),100000.5);
  for(const value of ['-1','1,000','NaN','Infinity','0.001','1e9','']) assert.throws(()=>parseMoneyInput(value));
});

test('carrier receipt/payment allocations match the exact cash amount and reject duplicates',()=>{
  assert.deepEqual(carrierPaymentLines([{id:'fee',amount:'60000'},{id:'fee2',amount:'40000'}],'100000'),[{id:'fee',amount:60000},{id:'fee2',amount:40000}]);
  for(const [lines,total] of [[[],'100'],[[{id:'x',amount:'50'},{id:'x',amount:'50'}],'100'],[[{id:'x',amount:'100'}],'99'],[[{id:'x',amount:'1.5'}],'1.5'],[[{id:'x',amount:'0'}],'0']])assert.throws(()=>carrierPaymentLines(lines,total));
});

test('fee payment detail retains proof metadata, real payment date, actor and matching allocations',()=>{
  const value={id:'payment',from:'2026-11-01',to:'2026-11-30',amount:30000,bankReference:'BANK-FEE-1',paidAt:'2026-11-29T09:00:00Z',reason:'Da thanh toan',fileName:'proof.png',actorAccountId:'admin',actorName:'admin@example.test',createdAt:'2026-11-30T09:00:00Z',lines:[{chargeId:'fee',trackingCode:'GHN-1',kind:'OUTBOUND',amount:30000}]};
  assert.deepEqual(readFeePayment(value),value);assert.throws(()=>readFeePayment({...value,paidAt:'bad'}));assert.throws(()=>readFeePayment({...value,amount:30001}));
});
