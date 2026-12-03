import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previousFinancePeriod, paymentChange, readFinanceOverviewData, uniqueFinanceIssues, financeOverviewQuery, financeDateRange, availableFinanceRange } from '../src/features/finance-overview.ts';

test('calendar periods include their future end while API requests stop at today',()=>{
  const now=new Date('2026-12-01T03:00:00Z');
  assert.deepEqual(financeDateRange('thisMonth',now),{from:'2026-12-01',to:'2026-12-31'});
  assert.deepEqual(financeDateRange('thisWeek',now),{from:'2026-11-30',to:'2026-12-06'});
  assert.deepEqual(financeDateRange('thisWeek',new Date('2026-12-31T03:00:00Z')),{from:'2026-12-28',to:'2027-01-03'});
  assert.deepEqual(financeDateRange('quarter',now),{from:'2026-10-01',to:'2026-12-31'});
  assert.deepEqual(financeDateRange('year',now),{from:'2026-01-01',to:'2026-12-31'});
  assert.deepEqual(financeDateRange('thisMonth',new Date('2024-02-01T03:00:00Z')),{from:'2024-02-01',to:'2024-02-29'});
  assert.deepEqual(availableFinanceRange(financeDateRange('thisMonth',now),'2026-12-01'),{from:'2026-12-01',to:'2026-12-01'});
  assert.equal(availableFinanceRange({from:'2026-12-10',to:'2026-12-20'},'2026-12-01'),null);
});

test('comparison uses the preceding equally long period across month and leap boundaries',()=>{
  assert.deepEqual(previousFinancePeriod({from:'2026-11-25',to:'2026-12-01'}),{from:'2026-11-18',to:'2026-11-24'});
  assert.deepEqual(previousFinancePeriod({from:'2024-03-01',to:'2024-03-01'}),{from:'2024-02-29',to:'2024-02-29'});
  assert.equal(previousFinancePeriod({from:'2000-01-01',to:'2000-01-01'}),null);
  assert.equal(paymentChange(0,0),0);assert.equal(paymentChange(100,0),null);assert.equal(paymentChange(50,100),-50);
});
test('overview preserves backend totals and unknown expenses, rejecting missing or invalid monetary data',()=>{
  const period={customerPaid:100000,onlinePaid:0,codCollected:100000,cashIncoming:0,cashOutgoing:0,cashNet:0,shippingTotal:30000};
  const balances={shopPending:95000,withdrawalReserved:0,shopAvailable:0,shopDisputed:0,carrierPayable:30000,codReceivable:100000};
  const data={overview:{from:'2026-11-25',to:'2026-12-01',asOf:'2026-12-01T01:00:00Z',period,balances,daily:[{date:'2026-12-01',cashReceived:0,cashOutgoing:0}]},performance:{revenueNet:5000,totalRecordedCost:20000,operatingResult:-15000,voucherCost:20000,shippingCost:0,affiliateCost:0,paymentFees:null,otherCost:null},alerts:[]};
  assert.equal(readFinanceOverviewData(data).performance.operatingResult,-15000);assert.equal(readFinanceOverviewData(data).performance.paymentFees,null);
  assert.equal(readFinanceOverviewData(data).overview.period.cashIncoming,0);
  assert.throws(()=>readFinanceOverviewData({...data,overview:{...data.overview,period:{...period,cashIncoming:NaN}}}));
  assert.throws(()=>readFinanceOverviewData({...data,performance:{...data.performance,totalRecordedCost:undefined}}));
  assert.throws(()=>readFinanceOverviewData({...data,overview:{...data.overview,balances:{...balances,unassignedShippingFees:'30000'}}}));
  assert.throws(()=>readFinanceOverviewData({...data,overview:{...data.overview,period:{...period,returnShippingDeducted:Infinity}}}));
});
test('actionable items are deduplicated without summing the same obligation twice',()=>{
  const issue={key:'FEE',label:'Carrier payable',amount:30000,count:0,section:'CARRIER_FEES',status:'ALL',severity:'warning'};
  assert.equal(uniqueFinanceIssues([issue,{...issue,key:'COPY'}]).length,1);
  assert.equal(uniqueFinanceIssues([{...issue,amount:0,count:0}]).length,0);
  const q=new URLSearchParams(financeOverviewQuery({from:'2026-11-25',to:'2026-12-01'},2,' ORDER ','ACTIVE'));
  assert.equal(q.get('from'),'2026-11-25');assert.equal(q.get('page'),'2');assert.equal(q.get('search'),'ORDER');assert.equal(q.get('status'),'ACTIVE');
});
