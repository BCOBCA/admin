import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildFinanceDetailRoute, readFinanceDetailRoute, financePaymentSummary } from '../src/features/finance-detail.ts';

const now=new Date('2026-12-11T08:00:00Z');
const overview={from:'2026-12-01',to:'2026-12-31'};
const available={from:'2026-12-01',to:'2026-12-11'};

test('card links retain cutoff and overview filters without serializing money',()=>{
  const href=buildFinanceDetailRoute({section:'ONLINE_PAYMENTS',title:'Thanh toán online',range:available,overviewRange:overview,preset:'thisMonth',status:'ALL',asOf:'2026-12-11T07:00:00Z'});
  assert.equal(href.pathname,'/finance/[section]');
  assert.equal(href.params.asOf,'2026-12-11T07:00:00Z');
  assert.equal(href.params.to,'2026-12-11');assert.equal(href.params.backTo,'2026-12-31');
  assert.equal(href.params.backPreset,'thisMonth');
  assert.equal('gross' in href.params,false);assert.equal('net' in href.params,false);
  const result=readFinanceDetailRoute(href.params,now);
  assert.equal(result.selection.section,'ONLINE_PAYMENTS');
  assert.equal(result.selection.asOf,href.params.asOf);
  assert.deepEqual(result.back.params,{from:'2026-12-01',to:'2026-12-31',preset:'thisMonth'});
});

test('current action queue retains historical overview when navigating back',()=>{
  const href=buildFinanceDetailRoute({section:'REFUNDS',title:'Hoàn tiền chờ xử lý',status:'ACTIVE',current:true,range:{from:'2026-12-11',to:'2026-12-11'},overviewRange:{from:'2026-11-01',to:'2026-11-30'},preset:'lastMonth'});
  const result=readFinanceDetailRoute(href.params,now);
  assert.equal(result.selection.current,true);assert.equal(result.selection.status,'ACTIVE');
  assert.equal(result.back.params.to,'2026-11-30');
});

test('economic routes use settled fees and direct links can request a calendar period',()=>{
  const result=readFinanceDetailRoute({section:'REVENUE',from:'2026-12-01',to:'2026-12-31'},now);
  assert.equal(result.selection.settledFeesOnly,true);
  assert.deepEqual(result.available,available);
  assert.equal(result.selection.title,'Phí sàn đã quyết toán');
  assert.equal(result.back.pathname,'/finance');
});

test('historical month links accept the exclusive end-of-period cutoff returned by the API',()=>{
  const result=readFinanceDetailRoute({section:'PAYMENT_EVENTS',from:'2026-11-01',to:'2026-11-30',asOf:'2026-11-30T17:00:00Z'},now);
  assert.equal(result.selection.asOf,'2026-11-30T17:00:00Z');
});

test('malformed links never become financial API paths or arbitrary return URLs',()=>{
  for(const params of [
    {section:'../../configuration'},
    {section:'PAYMENT_EVENTS',from:'2026-02-30',to:'2026-03-01'},
    {section:'PAYMENT_EVENTS',from:'2026-12-11',to:'2026-12-01'},
    {section:'PAYMENT_EVENTS',from:'2024-01-01',to:'2026-12-11'},
    {section:'PAYMENT_EVENTS',from:'2026-12-01',to:'2026-12-11',asOf:'broken'},
    {section:'PAYMENT_EVENTS',from:'2026-12-01',to:'2026-12-11',asOf:'2026-12-12T08:00:00Z'},
    {section:'PAYMENT_EVENTS',from:'2026-12-01',to:'2026-12-11',asOf:'2026-11-30T00:00:00Z'},
    {section:'STORES',storeId:'not-a-guid'},
  ])assert.throws(()=>readFinanceDetailRoute(params,now));
  const valid=readFinanceDetailRoute({section:'PAYMENT_EVENTS',backFrom:'https://example.com',backTo:'bad'},now);
  assert.equal(valid.back.pathname,'/finance');assert.deepEqual(valid.back.params,{});
});

test('payment summaries come from API data and retain zero and negative values',()=>{
  const p={customerPaid:0,refundPaid:61900,onlinePaid:0,onlineRefundPaid:61900,codCollected:42900,codRefundPaid:0};
  assert.deepEqual(financePaymentSummary('PAYMENT_EVENTS',p),{gross:0,refunded:61900,net:-61900});
  assert.deepEqual(financePaymentSummary('COD_PAYMENTS',p),{gross:42900,refunded:0,net:42900});
  assert.equal(financePaymentSummary('REVENUE',p),undefined);
});

test('detail route stays in authenticated stack and overview navigates without report modal',()=>{
  const layout=readFileSync(new URL('../app/_layout.tsx',import.meta.url),'utf8');
  const protectedRoutes=layout.match(/<Stack\.Protected guard=\{!!user\}>([\s\S]*?)<\/Stack\.Protected>/)?.[1]??'';
  assert.match(protectedRoutes,/name="finance\/\[section\]"/);
  const screen=readFileSync(new URL('../src/screens/FinanceOverviewScreen.tsx',import.meta.url),'utf8');
  assert.doesNotMatch(screen,/FinanceRecordDialog/);
  assert.match(screen,/buildFinanceDetailRoute/);
});
