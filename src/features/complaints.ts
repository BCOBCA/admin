export type CaseRecord = { id: string; type: string; code: string; orderId: string | null; storeId: string | null; storeName: string; amount: number; feeAmount: number; secondaryAmount: number; status: string; reference: string; reason: string; createdAt: string; direction?:string; paymentMethod?:string; category?:string;customerName?:string;refundedAmount?:number;paymentStatus?:string };
export type CasePage = { items: CaseRecord[]; page: number; pageSize: number; totalItems: number };
export type CaseDetail = { id: string; orderId: string; orderCode: string; mode: string; status: string; returnStage: string; amount: number; reason: string; evidence: string[]; createdAt: string; responseDueAt: string | null; shopResponse: string; returnCarrier: string; returnTrackingCode: string; returnReceivedAt: string | null; bankReceipt?:{provider:string;bankReference:string;amount:number;bankOccurredAt:string;postedAt:string}|null; restockReturnedItems?:boolean; shipments?:{id:string;attemptNumber:number;carrier:string;trackingCode:string;status:string;failureReason:string}[]; actualCashAmount?:number|null; roundingDifference?:number|null; transferStatus?:string; items: { orderItemId: string; productName: string; sku: string; quantity: number; amount: number }[]; history: { id: string; action: string; reason: string; createdAt: string; actorName?:string;evidence?:string[] }[] };
export const caseLabels: Record<string,string> = {
  UNALLOCATED_PAYMENT:'Tiền online chưa phân bổ / chuyển dư',PRE_DELIVERY_INCIDENT:'Sự cố hàng hóa trước khi giao',
  CUSTOMER_PAID:'Đã thanh toán',
  PENDING:'Chờ xử lý',
  APPROVED:'Đã duyệt',
  PAID:'Đã chi trả',
  REJECTED:'Đã từ chối',
  POSTED:'Đã ghi sổ',
  RETURN_HOLD:'Tạm giữ tranh chấp',
  COMPLETED:'Đã hoàn tất',
  OPEN:'Đang tiếp nhận',
  AWAITING_EVIDENCE:'Chờ minh chứng',
  RESOLVED:'Đã giải quyết',
  PARTIALLY_REFUNDED:'Hoàn tiền một phần',
  REFUNDED:'Đã hoàn tiền',
  UNPAID:'Chưa thanh toán',
  RETURN_RELEASE:'Giải phóng tiền tranh chấp',
  REFUND_DEBIT:'Điều chỉnh doanh thu hoàn tiền',
  CANCEL_PENDING:'Đang đối soát hủy vận đơn',CANCEL_REQUESTED:'Đang yêu cầu hủy',RECONCILE_REQUIRED:'Cần đối soát vận đơn',CANCELLED:'Đã hủy',FAILED:'Sự cố kết thúc',DELIVERED:'Đã giao hoàn',WAITING_SHOP:'Chờ shop phản hồi',
  WAITING_SHOP_CONFIRM:'Chờ shop xác nhận hoàn',RETURN_CREATING:'Đang tạo vận đơn hoàn',WAITING_PICKUP:'Chờ lấy hàng hoàn',WAITING_RETURN:'Chờ khách gửi trả',
  IN_TRANSIT:'Đang vận chuyển trả',
  RECEIVED:'Đã nhận hàng trả',
  INSPECTING:'Đang kiểm tra hàng',
  APPROVED_REFUND:'Đủ điều kiện hoàn tiền',
  ESCALATED:'Chuyển admin xử lý',
  LEGACY:'Yêu cầu trước đây',
  RETURN_REFUND:'Trả hàng và hoàn tiền',
  REFUND_ONLY:'Chỉ hoàn tiền'
};
const invalid = () => new Error('Dữ liệu khiếu nại không hợp lệ. Vui lòng tải lại.');
const object = (v: unknown): v is Record<string,unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const date = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v));
const record = (r: unknown): r is CaseRecord => object(r) && ['id','type','code','storeName','status','reference','reason'].every(k=>typeof r[k] === 'string') && [r.amount,r.feeAmount,r.secondaryAmount].every(finite) && date(r.createdAt) && (r.orderId===null||typeof r.orderId==='string') && (r.storeId===null||typeof r.storeId==='string');
export function readCasePage(value: unknown): CasePage {
  const v=value as CasePage;
  if(!v||!Array.isArray(v.items)||!v.items.every(record)||!Number.isSafeInteger(v.page)||v.page<1||!Number.isSafeInteger(v.pageSize)||v.pageSize<1||!Number.isSafeInteger(v.totalItems)||v.totalItems<0||v.items.length>v.pageSize||v.items.length>v.totalItems)throw invalid();return v;
}
export function readCase(value: unknown): CaseDetail {
  const v=value as CaseDetail;if(!v||typeof v.id!=='string'||typeof v.orderCode!=='string'||typeof v.mode!=='string'||typeof v.returnStage!=='string'||typeof v.status!=='string'||!finite(v.amount)||!Array.isArray(v.evidence)||!v.evidence.every(e=>typeof e==='string'&&/^https?:\/\//.test(e))||!Array.isArray(v.items)||!v.items.every(i=>i&&typeof i.productName==='string'&&Number.isInteger(i.quantity)&&i.quantity>0&&finite(i.amount))||!Array.isArray(v.history)||!v.history.every(e=>e&&typeof e.reason==='string'&&date(e.createdAt)))throw invalid();return v;
}
export type ComplaintDetail={complaint:{initiatorSide?:string;id:string;orderId?:string;refundId?:string|null;subject:string;resolution:string};evidence:string[];history:{id:string;action:string;reason:string;createdAt:string;actorName?:string;evidence?:string[]}[]};
export function readComplaint(value:unknown):ComplaintDetail{const v=value as ComplaintDetail;if(!v||!v.complaint||typeof v.complaint.id!=='string'||typeof v.complaint.subject!=='string'||typeof v.complaint.resolution!=='string'||!Array.isArray(v.evidence)||!v.evidence.every(e=>typeof e==='string'&&/^https?:\/\//.test(e))||!Array.isArray(v.history)||!v.history.every(e=>e&&typeof e.reason==='string'&&date(e.createdAt)))throw invalid();return v;}


export function caseQuery(range:{from:string;to:string},page=1,search='',status='ALL'){
  const q=new URLSearchParams({from:range.from,to:range.to,page:String(page),pageSize:'10'});
  if(search.trim())q.set('search',search.trim());if(status!=='ALL')q.set('status',status);return q.toString();
}
