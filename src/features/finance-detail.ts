import { validateRange, type DateRange, type Preset } from './dashboard.ts';
import { availableFinanceRange, financeDateRange } from './finance-overview.ts';

export type FinanceSelection={title:string;section:string;status?:string;current?:boolean;settledFeesOnly?:boolean;asOf?:string;storeId?:string;transactionType?:string};
export type FinanceRouteParams=Record<string,string|string[]|undefined>;
export const financeDetailSections:Record<string,{title:string;description:string}>={
  PAYMENT_EVENTS:{title:'Thanh toán và hoàn tiền',description:'Theo dõi tiền khách đã thanh toán và các khoản đã hoàn trong kỳ.'},
  ONLINE_PAYMENTS:{title:'Thanh toán online',description:'Các giao dịch thanh toán qua cổng và ví người dùng đã được xác nhận.'},
  COD_PAYMENTS:{title:'Thanh toán COD',description:'Các khoản thu hộ đã có xác nhận từ đơn vị vận chuyển.'},
  COMPLETED_REFUNDS:{title:'Tiền đã hoàn cho khách',description:'Các khoản hoàn tiền đã hoàn tất trong kỳ báo cáo.'},
  ECONOMICS:{title:'Doanh thu và chi phí của sàn',description:'Phí sàn đã quyết toán và chi phí đã ghi nhận, gồm các điều chỉnh.'},
  REVENUE:{title:'Phí sàn đã quyết toán',description:'Phí sàn và điều chỉnh theo thời điểm quyết toán thực tế.'},
  COSTS:{title:'Chi phí của sàn',description:'Voucher, vận chuyển và hoa hồng thuộc trách nhiệm của sàn.'},
  VOUCHER_COST:{title:'Voucher sàn tài trợ',description:'Chi phí tài trợ voucher và các khoản hoàn nhập đã ghi nhận.'},
  STORES:{title:'Tài chính cửa hàng',description:'Quyết toán, chuyển khoản và các khoản chờ xử lý của từng cửa hàng.'},
  SETTLEMENTS:{title:'Quyết toán cửa hàng',description:'Theo dõi quyền lợi của cửa hàng và trạng thái quyết toán.'},
  WITHDRAWALS:{title:'Yêu cầu rút tiền',description:'Tra cứu các yêu cầu rút tiền và trạng thái xử lý.'},
  SHOP_PAYMENTS:{title:'Chuyển khoản cho cửa hàng',description:'Các khoản tiền đã chuyển cho cửa hàng trong kỳ.'},
  INTERNAL:{title:'Quyết toán vào ví cửa hàng',description:'Các giao dịch ghi nhận trong sổ ví cửa hàng.'},
  REFUNDS:{title:'Hoàn tiền cho khách',description:'Các khoản hoàn tiền và tiến độ xử lý tại thời điểm báo cáo.'},
  DEBTS:{title:'Công nợ cửa hàng',description:'Các khoản công nợ thực tế cần thu hồi từ cửa hàng.'},
  CASH:{title:'Dòng tiền thực tế',description:'Các khoản tiền thực nhận và thực chi đã được xác nhận.'},
  CHARGES:{title:'Phí dịch vụ GHN',description:'Phí vận chuyển thực tế và các khoản điều chỉnh trong kỳ.'},
  SHIPPING_QUOTES:{title:'Vận đơn chờ phí thực tế',description:'Các vận đơn chưa có dữ liệu phí GHN thực tế đầy đủ.'},
  UNASSIGNED_SHIPPING:{title:'Phí chờ phân bổ trách nhiệm',description:'Các khoản phí chưa xác định bên chịu chi phí.'},
  PAYMENTS:{title:'Giao dịch cần kiểm tra',description:'Tra cứu dữ liệu thanh toán và đối chiếu nguồn xác nhận.'},
  CARRIER:{title:'Đối soát cần kiểm tra',description:'Các kỳ đối soát và khoản chênh lệch cần rà soát.'},
};
const presets:Preset[]=['today','yesterday','thisWeek','week','month','thisMonth','lastMonth','quarter','lastQuarter','year','lastYear','custom'];

export function buildFinanceDetailRoute(input:{section:string;title:string;range:DateRange;overviewRange:DateRange;preset:Preset;status?:string;current?:boolean;asOf?:string;transactionType?:string}){
  const params:Record<string,string>={section:input.section,title:input.title,from:input.range.from,to:input.range.to,status:input.status??'ALL',backFrom:input.overviewRange.from,backTo:input.overviewRange.to,backPreset:input.preset};
  if(input.current)params.current='true';if(input.asOf)params.asOf=input.asOf;if(input.transactionType)params.transactionType=input.transactionType;
  return {pathname:'/finance/[section]' as const,params};
}

export function readFinanceDetailRoute(params:FinanceRouteParams,now=new Date()){
  const get=(key:string)=>{const value=params[key];if(Array.isArray(value))throw new Error('Đường dẫn báo cáo không hợp lệ.');return value;};
  const section=get('section')??'';
  if(!Object.hasOwn(financeDetailSections,section))throw new Error('Không tìm thấy báo cáo tài chính này.');
  const meta=financeDetailSections[section],defaultRange=financeDateRange('thisMonth',now);
  const range={from:get('from')??defaultRange.from,to:get('to')??defaultRange.to};
  const calendarLimit=[financeDateRange('year',now).to,financeDateRange('thisWeek',now).to].sort().at(-1)!;
  if(validateRange(range.from,range.to,calendarLimit,366))throw new Error('Khoảng thời gian báo cáo không hợp lệ.');
  const asOf=get('asOf'),status=get('status')??'ALL',storeId=get('storeId'),transactionType=get('transactionType');
  if(!/^[A-Z_]{1,40}$/.test(status)||transactionType&&!/^[A-Z_]{1,40}$/.test(transactionType))throw new Error('Bộ lọc báo cáo không hợp lệ.');
  if(storeId&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(storeId))throw new Error('Mã cửa hàng không hợp lệ.');
  if(asOf){
    const cutoff=Date.parse(asOf),start=Date.parse(`${range.from}T00:00:00+07:00`),end=Date.parse(`${range.to}T00:00:00+07:00`)+86400000;
    if(!Number.isFinite(cutoff)||cutoff<start||cutoff>end||cutoff>now.getTime())throw new Error('Thời điểm dữ liệu không hợp lệ.');
  }
  const selection:FinanceSelection={title:get('title')?.trim().slice(0,120)||meta.title,section,status,current:get('current')==='true',asOf,storeId,transactionType,settledFeesOnly:['ECONOMICS','REVENUE','COSTS','VOUCHER_COST'].includes(section)};
  const backParams:Record<string,string>={};const backFrom=get('backFrom'),backTo=get('backTo'),backPreset=get('backPreset');
  if(backFrom&&backTo&&!validateRange(backFrom,backTo,calendarLimit,366)){backParams.from=backFrom;backParams.to=backTo;if(presets.includes(backPreset as Preset))backParams.preset=backPreset!;}
  return {selection,range,available:availableFinanceRange(range,financeDateRange('today',now).to),description:meta.description,back:{pathname:'/finance' as const,params:backParams}};
}

export function financePaymentSummary(section:string,period:Record<string,number>){
  const keys=section==='PAYMENT_EVENTS'?['customerPaid','refundPaid']:section==='ONLINE_PAYMENTS'?['onlinePaid','onlineRefundPaid']:section==='COD_PAYMENTS'?['codCollected','codRefundPaid']:undefined;
  if(!keys)return undefined;
  const gross=period[keys[0]],refunded=period[keys[1]];
  if(!Number.isFinite(gross)||!Number.isFinite(refunded))return undefined;
  return {gross,refunded,net:gross-refunded};
}
