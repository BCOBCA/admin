import { dateRange, type DateRange, type Preset } from './dashboard.ts';

// Temporarily hide Excel actions in all finance views.
export const FINANCE_EXCEL_ENABLED=false;

export function financeDateRange(preset:Preset,now=new Date()):DateRange{
  const range=dateRange(preset,now),[year,month]=range.to.split('-').map(Number);
  if(preset==='thisMonth')return {...range,to:new Date(Date.UTC(year,month,0)).toISOString().slice(0,10)};
  if(preset==='thisWeek')return {...range,to:new Date(Date.parse(`${range.from}T00:00:00Z`)+6*86400000).toISOString().slice(0,10)};
  if(preset==='quarter')return {...range,to:new Date(Date.UTC(year,Math.floor((month-1)/3)*3+3,0)).toISOString().slice(0,10)};
  if(preset==='year')return {...range,to:`${year}-12-31`};
  return range;
}
export function availableFinanceRange(range:DateRange,today:string):DateRange|null{
  return range.from>today?null:{from:range.from,to:range.to>today?today:range.to};
}

export type FinanceDay={date:string;cashReceived:number;cashOutgoing:number};
export type FinanceAnalyticDay={date:string;revenue:number;cost:number;online:number;cod:number};
export type FinanceStore={storeId:string;storeName:string;logoUrl:string;pending:number;settledInPeriod:number;reserved:number;paidInPeriod:number;debt:number};
export function readFinanceStorePage(value:unknown):{items:FinanceStore[];page:number;pageSize:number;totalItems:number}{
  const p=value as {items:FinanceStore[];page:number;pageSize:number;totalItems:number};
  if(!p||!Array.isArray(p.items)||!Number.isInteger(p.page)||p.page<1||!Number.isInteger(p.pageSize)||p.pageSize<1||!Number.isInteger(p.totalItems)||p.totalItems<0
    ||!p.items.every(s=>s&&typeof s.storeId==='string'&&typeof s.storeName==='string'&&typeof s.logoUrl==='string'&&[s.pending,s.settledInPeriod,s.reserved,s.paidInPeriod,s.debt].every(n=>typeof n==='number'&&Number.isFinite(n))))throw new Error('Dữ liệu tài chính cửa hàng không hợp lệ.');
  return p;
}
export type FinanceIssue={key:string;label:string;amount:number;count:number;section:string;status:string;severity:string};
export function financeStatusLabel(status:string){
  const labels:Record<string,string>={PENDING_AT_CUTOFF:'Chưa hoàn tất tại thời điểm báo cáo',PROTECTION:'Trong thời gian bảo vệ',RETURN_HOLD:'Giữ do tranh chấp',READY_TO_SETTLE:'Đủ điều kiện quyết toán',WAITING_PAYMENT:'Chờ xác nhận tiền',FINANCE_REVIEW:'Cần rà soát',SETTLED:'Đã quyết toán',PAID:'Đã thanh toán',PARTIALLY_REFUNDED:'Đã hoàn một phần',REFUNDED:'Đã hoàn toàn bộ',PENDING:'Chờ xử lý',APPROVED:'Đã duyệt',COMPLETED:'Hoàn tất',CANCELLED:'Đã hủy',POSTED:'Đã ghi nhận',CONFIRMED:'Đã đối chiếu',CUSTOMER_PAID:'Khách đã thanh toán',NO_SETTLEMENT:'Chưa ghi nhận quyết toán'};
  return labels[status]??'Chưa xác định';
}
export type FinanceOverviewData={overview:{from:string;to:string;asOf:string;period:Record<string,number>;balances:Record<string,number>;daily:FinanceDay[]};performance:{revenueNet:number;totalRecordedCost:number;operatingResult:number;voucherCost:number;shippingCost:number;affiliateCost:number;paymentFees:number|null;otherCost:number|null};alerts:FinanceIssue[];daily?:FinanceAnalyticDay[];limitations?:string[]};
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const numeric=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value);
const validDate=(value:unknown)=>typeof value==='string'&&Number.isFinite(Date.parse(value));
export function readFinanceOverviewData(value:unknown):FinanceOverviewData{
  if(!object(value)||!object(value.overview)||!object(value.performance))throw new Error('Dữ liệu tổng quan tài chính không hợp lệ.');
  const o=value.overview,p=value.performance;
  if(!validDate(o.from)||!validDate(o.to)||!validDate(o.asOf)||!object(o.period)||!object(o.balances)
    ||!Object.values(o.period).every(numeric)||!Object.values(o.balances).every(numeric)
    ||!['customerPaid','onlinePaid','codCollected','refundPaid','customerPaidNet','cashIncoming','cashOutgoing','cashNet','shippingTotal','codMatchedGross','carrierCashPaid','shopSettled','shopPaid'].every(key=>numeric((o.period as Record<string,unknown>)[key]))
    ||!['shopPending','withdrawalReserved','shopAvailable','shopDisputed','carrierPayable','codReceivable','openingCodReceivable','openingCarrierPayable','refundPending','shopDebt'].every(key=>numeric((o.balances as Record<string,unknown>)[key]))
    ||!['revenueNet','totalRecordedCost','operatingResult','voucherCost','shippingCost','affiliateCost'].every(key=>numeric(p[key]))
    ||![p.paymentFees,p.otherCost].every(n=>n===null||numeric(n))
    ||!Array.isArray(o.daily)||!o.daily.every(d=>object(d)&&validDate(d.date)&&numeric(d.cashReceived)&&numeric(d.cashOutgoing))
    ||!Array.isArray(value.alerts)||!value.alerts.every(a=>object(a)&&['key','label','section','status','severity'].every(k=>typeof a[k]==='string')&&numeric(a.amount)&&Number.isInteger(a.count)&&(a.count as number)>=0))throw new Error('Dữ liệu tổng quan tài chính không hợp lệ.');
  if(value.daily!==undefined&&(!Array.isArray(value.daily)||!value.daily.every(d=>object(d)&&validDate(d.date)&&['revenue','cost','online','cod'].every(k=>numeric(d[k])))))throw new Error('Dữ liệu biểu đồ tài chính không hợp lệ.');
  if(value.limitations!==undefined&&(!Array.isArray(value.limitations)||!value.limitations.every(s=>typeof s==='string')))throw new Error('Ghi chú tài chính không hợp lệ.');
  return value as unknown as FinanceOverviewData;
}

export function previousFinancePeriod(range:DateRange):DateRange|null{
  const first=Date.parse(`${range.from}T00:00:00Z`),last=Date.parse(`${range.to}T00:00:00Z`),duration=last-first+86400000;
  if(!Number.isFinite(duration)||duration<=0)return null;
  const from=new Date(first-duration).toISOString().slice(0,10),to=new Date(first-86400000).toISOString().slice(0,10);
  return from<'2000-01-01'?null:{from,to};
}
export function paymentChange(current:number,previous:number):number|null{
  if(previous===0)return current===0?0:null;
  return (current-previous)/Math.abs(previous)*100;
}
export function financeOverviewQuery(range:DateRange,page=1,search='',status='ALL',settledFeesOnly=false,filters:Record<string,string|undefined>={}){
  const q=new URLSearchParams({from:range.from,to:range.to,page:String(page),pageSize:'10'});
  if(settledFeesOnly)q.set('settledFeesOnly','true');
  for(const key of ['paymentMethod','transactionType','direction','asOf','storeId'])if(filters[key]&&filters[key]!=='ALL')q.set(key,filters[key]!);
  if(search.trim())q.set('search',search.trim());if(status!=='ALL')q.set('status',status);return q.toString();
}
export function financeChartBuckets(days:FinanceAnalyticDay[]):FinanceAnalyticDay[]{
  const sorted=[...days].sort((a,b)=>a.date.localeCompare(b.date));
  const grouped=new Map<string,FinanceAnalyticDay>();
  sorted.forEach((day,index)=>{
    const key=sorted.length>93?`${day.date.slice(0,7)}-01`:sorted.length>31?sorted[Math.floor(index/7)*7].date:day.date;
    const current=grouped.get(key)??{date:key,revenue:0,cost:0,online:0,cod:0};
    for(const field of ['revenue','cost','online','cod'] as const)current[field]+=day[field];
    grouped.set(key,current);
  });
  return [...grouped.values()];
}
export function uniqueFinanceIssues(issues:FinanceIssue[]):FinanceIssue[]{
  return [...new Map(issues.filter(i=>i.amount!==0||i.count>0).map(i=>[`${i.section}/${i.status}`,i])).values()];
}
