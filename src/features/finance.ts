export type FinanceRecord = { id: string; type: string; code: string; orderId: string | null; storeId: string | null; storeName: string; amount: number; feeAmount: number; secondaryAmount: number; status: string; reference: string; reason: string; createdAt: string; direction?:string; paymentMethod?:string };
export type FinancePage = { items: FinanceRecord[]; page: number; pageSize: number; totalItems: number };
export type FinanceDay = { date: string; customerPaid: number; cashReceived: number; shopPaid: number; shippingPaid: number; refunded: number; cashOutgoing?:number; affiliatePaid?:number };
export type FinanceOverview = { from: string; to: string; asOf: string; period: Record<string,number>; balances: Record<string,number>; daily: FinanceDay[]; recent: FinanceRecord[]; notices: string[] };
export type FinanceSettings = { protectionDays: number; shopResponseHours: number; minimumWithdrawal: number; maximumWithdrawal: number; revision: string; sponsorStandardShipping: boolean };
export type CaseDetail = { id: string; orderId: string; orderCode: string; mode: string; status: string; returnStage: string; amount: number; reason: string; evidence: string[]; createdAt: string; responseDueAt: string | null; shopResponse: string; returnCarrier: string; returnTrackingCode: string; returnReceivedAt: string | null; actualCashAmount?:number|null; roundingDifference?:number|null; transferStatus?:string; items: { orderItemId: string; productName: string; sku: string; quantity: number; amount: number }[]; history: { id: string; action: string; reason: string; createdAt: string; actorName?:string }[] };
export const financeTabs = [{ key:'OVERVIEW',label:'Tổng quan' },{ key:'TRANSACTIONS',label:'Thu chi' },{ key:'SETTLEMENTS',label:'Quyết toán đơn hàng' },{ key:'CARRIER',label:'Đối soát vận chuyển' },{ key:'STORES',label:'Số dư cửa hàng' },{ key:'WITHDRAWALS',label:'Yêu cầu rút tiền' },{ key:'REFUNDS',label:'Hoàn tiền' },{ key:'CONFIGURATION',label:'Cấu hình' }] as const;
export type FinanceTab = typeof financeTabs[number]['key'];
export const financeLabels: Record<string,string> = {
  CARRIER_FEE_PAYMENT:'Thanh toán phí GHN',SHIPMENT:'Vận đơn',delivered:'Giao hàng thành công',
  READY_TO_SETTLE:'Chờ cộng số dư',WAITING_PAYMENT:'Chờ xác nhận khách thanh toán',
  SETTLEMENT_PREVIEW:'Dự kiến quyết toán',NO_SETTLEMENT:'Không phát sinh quyết toán',
  AFFILIATE_PAID:'Chi hoa hồng affiliate',CUSTOMER_PAID:'Đã thanh toán',CANCELLATION:'Hoàn do hủy đơn',BANK_TRANSFER:'Chuyển khoản ngân hàng',PAYOS:'PayOS',MOMO:'MoMo',IN:'Tiền vào',OUT:'Tiền ra',
  COD_TRANSFER:'Yêu cầu nhận COD',FINANCE_REVIEW:'Cần rà soát tài chính',CARRIER_ABSORBED:'Vận chuyển tự chịu phí',CARRIER_COMPENSATION:'Nhận bồi thường vận chuyển',CARRIER_CLAIM:'Yêu cầu bồi thường vận chuyển',RECEIVED_COMPENSATION:'Đã nhận bồi thường',PENDING:'Chờ xử lý',APPROVED:'Đã duyệt',PAID:'Đã chi trả',FAILED:'Chuyển tiền thất bại',REJECTED:'Đã từ chối',CONFIRMED:'Đã khớp',EXCEPTION:'Cần xử lý chênh lệch',POSTED:'Đã ghi sổ',SETTLED:'Đã vào số dư shop',PROTECTION:'Chờ hết bảo vệ',RETURN_HOLD:'Tạm giữ tranh chấp',WAITING_FUNDS:'Chờ tiền về sàn',CANCELLED:'Đã hủy',COMPLETED:'Đã hoàn tất',AVAILABLE:'Khả dụng',DEBT:'Đang có công nợ',PAYABLE:'Còn phải trả',ESTIMATED:'Chưa xác nhận phí',OPEN:'Đang tiếp nhận',AWAITING_EVIDENCE:'Chờ minh chứng',RESOLVED:'Đã giải quyết',PARTIALLY_REFUNDED:'Hoàn tiền một phần',REFUNDED:'Đã hoàn tiền',UNPAID:'Chưa thanh toán',
  RETURN_RELEASE:'Giải phóng tiền tranh chấp',SETTLEMENT_CREDIT:'Doanh thu vào số dư',SHIPPING_DEBIT:'Phí shop chịu',DEBT_OFFSET:'Cấn trừ công nợ',LEGACY_DEBT_RECOVERY:'Thu hồi công nợ cũ',REFUND_DEBIT:'Điều chỉnh doanh thu hoàn tiền',WITHDRAW_HOLD:'Giữ tiền yêu cầu rút',WITHDRAW_RELEASE:'Giải phóng tiền giữ',WITHDRAW_PAID:'Chuyển tiền cho shop',CARRIER_CASH:'Chi phí vận chuyển',COD_RECEIPT:'Nhận tiền COD',ONLINE_RECEIPT:'Nhận tiền online',REFUND_PAID:'Hoàn tiền cho khách',LEGACY_SHOP_PAID:'Chi trả shop trước đây',
  WAITING_SHOP:'Chờ shop phản hồi',WAITING_RETURN:'Chờ khách gửi trả',IN_TRANSIT:'Đang vận chuyển trả',RECEIVED:'Đã nhận hàng trả',INSPECTING:'Đang kiểm tra hàng',APPROVED_REFUND:'Đủ điều kiện hoàn tiền',ESCALATED:'Chuyển admin xử lý',LEGACY:'Yêu cầu trước đây',OUTBOUND:'Phí giao hàng',RETURN_TO_SENDER:'Phí chuyển hoàn',CUSTOMER_RETURN:'Phí trả hàng',REDELIVERY:'Phí giao lại',COD:'Thu hộ COD',TRANSFER:'Phí chuyển COD',SURCHARGE:'Phụ phí',RETURN_REFUND:'Trả hàng và hoàn tiền',REFUND_ONLY:'Chỉ hoàn tiền',
};
export type CashFilters={direction?:string;transactionType?:string;paymentMethod?:string};
export type CashSummary={incoming:number;outgoing:number;net:number;count:number};
export function readCashSummary(value:unknown):CashSummary{
  const v=value as CashSummary;
  if(!v||![v.incoming,v.outgoing,v.net].every(finite)||v.incoming<0||v.outgoing<0||Math.abs(v.incoming-v.outgoing-v.net)>.005||!Number.isSafeInteger(v.count)||v.count<0)throw invalid();
  return v;
}
export function financeQuery(range: { from: string; to: string },page = 1,search = '',status = 'ALL',storeId = '',filters:CashFilters={}) {
  const q = new URLSearchParams({from:range.from,to:range.to,page:String(page),pageSize:'10'});
  if(search.trim())q.set('search',search.trim());if(status !== 'ALL')q.set('status',status);if(storeId)q.set('storeId',storeId);
  for(const [key,value] of Object.entries(filters))if(value&&value!=='ALL')q.set(key,value);
  return q.toString();
}
const invalid = () => new Error('Dữ liệu tài chính không hợp lệ. Vui lòng tải lại.');
const object = (v: unknown): v is Record<string,unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const date = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v));
const record = (r: unknown): r is FinanceRecord => object(r) && ['id','type','code','storeName','status','reference','reason'].every(k=>typeof r[k] === 'string') && [r.amount,r.feeAmount,r.secondaryAmount].every(finite) && date(r.createdAt) && (r.orderId===null||typeof r.orderId==='string') && (r.storeId===null||typeof r.storeId==='string');
export function readFinancePage(value: unknown): FinancePage {
  const v=value as FinancePage;
  if(!v||!Array.isArray(v.items)||!v.items.every(record)||!Number.isSafeInteger(v.page)||v.page<1||!Number.isSafeInteger(v.pageSize)||v.pageSize<1||!Number.isSafeInteger(v.totalItems)||v.totalItems<0||v.items.length>v.pageSize||v.items.length>v.totalItems)throw invalid();return v;
}
export function readFinanceOverview(value: unknown): FinanceOverview {
  const v=value as FinanceOverview;
  if(!v||!object(v.period)||!object(v.balances)||!['cashIncoming','cashOutgoing','cashNet','affiliateCashPaid','codPaidConfirmed','codPaidUnverified','codPaidUnverifiedCount'].every(k=>finite(v.period[k]))||!finite(v.balances.financialReviewCount))throw invalid();
  if(!v||!date(v.asOf)||!date(v.from)||!date(v.to)||!object(v.period)||!object(v.balances)||!['customerPaid','onlinePaid','codCollected','platformFee','shopSettled','shippingFees','shippingTotal','compensationReceived','platformVoucherSubsidy','failedReturnFees','customerReturnFees','otherShippingFees','platformShippingCost','shopShippingCost','customerShippingCost','onlineCashReceived','codCashReceived','carrierFeesOffset','shopPaid','refundPaid','carrierCashPaid'].every(k=>finite(v.period[k]))||!['shopAvailable','shopPending','shopDisputed','withdrawalReserved','shopDebt','codReceivable','carrierPayable','refundPending','unverifiedShippingFees','compensationPending'].every(k=>finite(v.balances[k]))||!Array.isArray(v.daily)||!v.daily.every(d=>d&&date(d.date)&&[d.customerPaid,d.cashReceived,d.shopPaid,d.shippingPaid,d.refunded].every(finite))||!Array.isArray(v.recent)||!v.recent.every(record)||!Array.isArray(v.notices)||!v.notices.every(n=>typeof n==='string'))throw invalid();return v;
}
export function readFinanceSettings(value: unknown): FinanceSettings {
  const v=value as FinanceSettings;if(!v||v.protectionDays!==7||!Number.isInteger(v.shopResponseHours)||v.shopResponseHours<1||v.shopResponseHours>168||!finite(v.minimumWithdrawal)||!finite(v.maximumWithdrawal)||v.minimumWithdrawal<=0||v.maximumWithdrawal<v.minimumWithdrawal||typeof v.revision!=='string'||typeof v.sponsorStandardShipping!=='boolean')throw invalid();return v;
}
export function readCase(value: unknown): CaseDetail {
  const v=value as CaseDetail;if(!v||typeof v.id!=='string'||typeof v.orderCode!=='string'||typeof v.mode!=='string'||typeof v.returnStage!=='string'||typeof v.status!=='string'||!finite(v.amount)||!Array.isArray(v.evidence)||!v.evidence.every(e=>typeof e==='string'&&/^https?:\/\//.test(e))||!Array.isArray(v.items)||!v.items.every(i=>i&&typeof i.productName==='string'&&Number.isInteger(i.quantity)&&i.quantity>0&&finite(i.amount))||!Array.isArray(v.history)||!v.history.every(e=>e&&typeof e.reason==='string'&&date(e.createdAt)))throw invalid();return v;
}
export function parseMoneyInput(value: string) {
  if(!/^\d+(\.\d{1,2})?$/.test(value.trim()))throw new Error('Nhập số tiền bằng đồng, không dùng dấu phân cách hàng nghìn.');const n=Number(value);if(!finite(n)||n<0||n>99999999999999)throw new Error('Số tiền vượt giới hạn.');return n;
}

export function carrierPaymentLines(lines:{id:string;amount:string}[],amount:string) {
  const total=parseMoneyInput(amount),result=lines.map(l=>({id:l.id,amount:parseMoneyInput(l.amount)}));
  if(!result.length||result.length>200||result.some(l=>!l.id||l.amount<=0||!Number.isInteger(l.amount))||new Set(result.map(l=>l.id)).size!==result.length||result.reduce((sum,l)=>sum+l.amount,0)!==total)
    throw new Error('Số tiền thực tế phải bằng tổng phân bổ; mỗi khoản cần số nguyên đồng lớn hơn 0.');
  return result;
}

export type ComplaintDetail={complaint:{id:string;orderId?:string;refundId?:string|null;subject:string;resolution:string};evidence:string[];history:{id:string;action:string;reason:string;createdAt:string;actorName?:string}[]};
export function readComplaint(value:unknown):ComplaintDetail{const v=value as ComplaintDetail;if(!v||!v.complaint||typeof v.complaint.id!=='string'||typeof v.complaint.subject!=='string'||typeof v.complaint.resolution!=='string'||!Array.isArray(v.evidence)||!v.evidence.every(e=>typeof e==='string'&&/^https?:\/\//.test(e))||!Array.isArray(v.history)||!v.history.every(e=>e&&typeof e.reason==='string'&&date(e.createdAt)))throw invalid();return v;}

export type CarrierBatchDetail={input:{reference:string;bankReference:string;note:string;cashReceived:number;chargeIds:string[]};status:string;codAmount:number;feeOffset:number;difference:number;lines:{shipmentId:string;trackingCode:string;orderCode:string;codAmount:number}[]};
export function readCarrierBatch(value:unknown):CarrierBatchDetail{const v=value as CarrierBatchDetail;if(!v||!v.input||typeof v.input.reference!=='string'||!Array.isArray(v.input.chargeIds)||![v.input.cashReceived,v.codAmount,v.feeOffset,v.difference].every(finite)||!Array.isArray(v.lines)||!v.lines.every(l=>l&&typeof l.trackingCode==='string'&&finite(l.codAmount)))throw invalid();return v;}
