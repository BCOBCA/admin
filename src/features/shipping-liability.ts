export type ShippingHistory={id:string;previousEventId:string|null;kind:string;reference:string;amount:number;platformCost:number;shopLiability:number;customerLiability:number;unassignedLiability:number;carrierLiability:number;customerRecoveryAmount:number;occurredAt:string;createdAt:string;cause:string;caseType:string;caseId:string|null;evidenceReference:string;detailsJson:string};
export type ShippingCase={id:string;type:string;description:string;status:string;mode:string;createdAt:string;refundAmount:number|null;customerRefundAmount:number|null;returnReceived?:boolean};
export type ShippingWorkflow={orderCode:string;trackingCode:string;shipmentStatus:string;orderStatus:string;deliveredAt:string|null;customerPaymentVerified:boolean;hasActiveAfterSales:boolean};
export type ShippingDetail={id:string;shipmentId:string;orderId:string;kind:string;reference:string;asOf:string;actualConfirmed:boolean;amount:number;estimatedAmount:number;platformCost:number;shopLiability:number;customerLiability:number;unassignedLiability:number;carrierLiability:number;paid:number;offset:number;carrierPayable:number;carrierRefundReceivable:number;shopRecovered:number;shopDebt:number|null;customerDeductionReserved:number;customerRecovered:number;customerRemaining:number;customerRefundDue:number;originalCustomerShippingPaid:number;originalShippingRefundReserved:number;originalShippingRefundPaid:number;history:ShippingHistory[];cases:ShippingCase[];workflow?:ShippingWorkflow|null};
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const number=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const date=(v:unknown)=>typeof v==='string'&&Number.isFinite(Date.parse(v));
export function readShippingDetail(value:unknown):ShippingDetail{
  if(!object(value)||!['id','shipmentId','orderId','kind','reference'].every(k=>typeof value[k]==='string')||!date(value.asOf)||typeof value.actualConfirmed!=='boolean'
    ||!['amount','estimatedAmount','platformCost','shopLiability','customerLiability','unassignedLiability','carrierLiability','paid','offset','carrierPayable','carrierRefundReceivable','shopRecovered','customerDeductionReserved','customerRecovered','customerRemaining','customerRefundDue','originalCustomerShippingPaid','originalShippingRefundReserved','originalShippingRefundPaid'].every(k=>number(value[k]))
    ||!(value.shopDebt===null||number(value.shopDebt))||!Array.isArray(value.history)||!value.history.every(e=>object(e)&&['id','kind','reference','cause','caseType','evidenceReference','detailsJson'].every(k=>typeof e[k]==='string')
      &&(e.previousEventId===null||typeof e.previousEventId==='string')&&(e.caseId===null||typeof e.caseId==='string')&&date(e.occurredAt)&&date(e.createdAt)
      &&['amount','platformCost','shopLiability','customerLiability','unassignedLiability','carrierLiability','customerRecoveryAmount'].every(k=>number(e[k])))
    ||!Array.isArray(value.cases)||!value.cases.every(c=>object(c)&&['id','type','description','status','mode'].every(k=>typeof c[k]==='string')&&date(c.createdAt)&&(c.refundAmount===null||number(c.refundAmount))&&(c.customerRefundAmount===null||number(c.customerRefundAmount))))
    throw new Error('Dữ liệu trách nhiệm phí vận chuyển không hợp lệ.');
  const detail=value as unknown as ShippingDetail;
  if(detail.workflow!=null&&(!object(detail.workflow)||!['orderCode','trackingCode','shipmentStatus','orderStatus'].every(k=>typeof (detail.workflow as unknown as Record<string,unknown>)[k]==='string')
    ||!(detail.workflow.deliveredAt===null||date(detail.workflow.deliveredAt))||typeof detail.workflow.customerPaymentVerified!=='boolean'||typeof detail.workflow.hasActiveAfterSales!=='boolean'))
    throw new Error('Không đọc được trạng thái vận đơn. Vui lòng tải lại chi tiết.');
  if(Math.round((detail.platformCost+detail.shopLiability+detail.customerLiability+detail.unassignedLiability+detail.carrierLiability)*100)!==Math.round(detail.amount*100))
    throw new Error('Phân bổ phí không khớp tổng hóa đơn. Cần đối soát dữ liệu.');
  return detail;
}
export const shippingCauses=[
  ['SUCCESS','Giao thành công'],['CUSTOMER_REFUSAL','Khách từ chối nhận'],['CUSTOMER_UNREACHABLE','Không liên hệ được khách'],
  ['CUSTOMER_CHANGE_IN_TRANSIT','Khách đổi ý khi đang giao'],['CUSTOMER_CHANGE_AFTER_DELIVERY','Khách đổi ý sau nhận'],
  ['SHOP_FAULT','Lỗi shop'],['PLATFORM_FAULT','Lỗi sàn'],['CARRIER_INCIDENT','Sự cố GHN'],['UNDETERMINED','Chưa xác định'],
] as const;
export const shippingActions={BASELINE:'Phí gốc',INVOICE:'Điều chỉnh hóa đơn',LIABILITY:'Quyết định trách nhiệm',CUSTOMER_DEDUCTION:'Phí hoàn trong khoản hoàn tiền'} as const;
export type ShippingMode='liability'|'invoice-adjustments'|'customer-deduction'|'customer-deduction-release';
export function shippingNeedsCase(cause:string){return ['SHOP_FAULT','PLATFORM_FAULT','CUSTOMER_CHANGE_AFTER_DELIVERY'].includes(cause);}
export function shippingCasesFor(data:ShippingDetail,mode:ShippingMode,cause=''):ShippingCase[]{
  if(mode==='invoice-adjustments'||mode==='liability'&&!shippingNeedsCase(cause))return [];
  const decision=data.history.filter(h=>h.kind==='LIABILITY').at(-1);
  return data.cases.filter(c=>mode==='liability'
    ?cause!=='CUSTOMER_CHANGE_AFTER_DELIVERY'||c.type==='REFUND'&&c.mode==='RETURN_REFUND'
    :c.type==='REFUND'&&c.status==='APPROVED'&&c.mode==='RETURN_REFUND'&&c.returnReceived===true
      &&(mode==='customer-deduction'
        ?decision?.cause==='CUSTOMER_CHANGE_AFTER_DELIVERY'&&decision.caseType==='REFUND'&&decision.caseId===c.id
        :data.history.filter(h=>h.kind==='CUSTOMER_DEDUCTION'&&h.caseId===c.id).reduce((sum,h)=>sum+h.customerRecoveryAmount,0)>0));
}
export function shippingCauseReason(data:ShippingDetail,cause:string):string{
  if(!data.actualConfirmed)return 'Chờ có phí GHN thực tế trước khi phân bổ bên chịu phí.';
  if(cause==='UNDETERMINED'||cause==='CARRIER_INCIDENT')return '';
  const w=data.workflow;
  if(!w)return 'Chưa có trạng thái vận đơn để kiểm tra điều kiện. Vui lòng tải lại sau khi backend được cập nhật.';
  if(cause==='SUCCESS'){
    if(data.kind!=='OUTBOUND'||!w.deliveredAt||!['DELIVERED','COMPLETED'].includes(w.orderStatus))return 'Chỉ dùng cho phí giao của đơn đã giao thành công.';
    if(!w.customerPaymentVerified)return 'Chờ xác thực khách đã thanh toán; hệ thống sẽ tự phân bổ khi đủ dữ liệu.';
    if(w.hasActiveAfterSales)return 'Đơn còn khiếu nại hoặc trả hàng đang xử lý. Chờ có kết luận.';
  }
  if(['CUSTOMER_REFUSAL','CUSTOMER_UNREACHABLE','CUSTOMER_CHANGE_IN_TRANSIT'].includes(cause)
    &&(w.deliveredAt||!['returned','return','returning','delivery_fail','cancel','CANCELLED'].includes(w.shipmentStatus)))return 'Chỉ dùng khi giao thất bại hoặc đang hoàn về trước khi khách nhận hàng.';
  if(cause==='CUSTOMER_CHANGE_AFTER_DELIVERY'&&(data.kind!=='CUSTOMER_RETURN'||!w.deliveredAt))return 'Chỉ dùng cho phí hoàn thực tế sau khi khách đã nhận hàng.';
  if(shippingNeedsCase(cause)&&!shippingCasesFor(data,'liability',cause).length)return 'Cần hồ sơ khiếu nại hoặc trả hàng đã có kết luận trước khi phân bổ theo lỗi.';
  return '';
}
export function shippingWorkflowActions(data:ShippingDetail){
  const returnReason=(mode:ShippingMode)=>!data.actualConfirmed?'Chờ có phí GHN thực tế.':data.kind!=='CUSTOMER_RETURN'?'Chỉ áp dụng cho phí vận chuyển hoàn hàng.':!shippingCasesFor(data,mode).length?'Cần hồ sơ trả hàng đủ điều kiện và quyết định liên quan đến khoản khấu trừ.':'';
  return [
    {mode:'liability' as const,title:'Phân bổ bên chịu phí',description:'Áp dụng kết luận xử lý cho khoản phí đã ghi nhận.',blockedReason:!data.actualConfirmed?'Chờ có phí GHN thực tế trước khi phân bổ bên chịu phí.':''},
    {mode:'invoice-adjustments' as const,title:data.actualConfirmed?'Cập nhật phí GHN':'Nhập phí từ chứng từ GHN',description:data.actualConfirmed?'Dùng khi phí trên bảng kê GHN khác tổng phí đã ghi nhận.':'Dùng khi đã có bảng kê hoặc chứng từ phí GHN cần nhập bổ sung.',blockedReason:''},
    {mode:'customer-deduction' as const,title:'Trừ phí hoàn vào tiền hoàn khách',description:'Chuẩn bị khoản khấu trừ; chỉ thực hiện khi admin hoàn tiền thành công.',blockedReason:returnReason('customer-deduction')||(data.customerRemaining-data.customerDeductionReserved<=0?'Không có phí hoàn khách còn phải chịu để khấu trừ.':'')},
    {mode:'customer-deduction-release' as const,title:'Bỏ khoản khấu trừ phí hoàn',description:'Gỡ khoản đang giữ trước khi thực hiện hoàn tiền cho khách.',blockedReason:returnReason('customer-deduction-release')||(data.customerDeductionReserved<=0?'Không có khoản khấu trừ phí hoàn đang giữ.':'')},
  ];
}
export function shippingDeductionLimit(data:ShippingDetail,mode:ShippingMode,caseId:string){
  const selected=shippingCasesFor(data,mode).find(c=>c.id===caseId);if(!selected)return 0;
  if(mode==='customer-deduction-release')return Math.max(0,data.history.filter(h=>h.kind==='CUSTOMER_DEDUCTION'&&h.caseId===caseId).reduce((sum,h)=>sum+h.customerRecoveryAmount,0));
  if(mode==='customer-deduction')return Math.max(0,Math.min(data.customerRemaining-data.customerDeductionReserved,selected.customerRefundAmount??0));
  return 0;
}
export function shippingAttemptRejected(status:number){return status>=400&&status<500&&status!==408;}
export function vietnamDateTimeInput(now=new Date()):string{return new Date(now.getTime()+7*3600000).toISOString().slice(0,16);}
export function vietnamInputToInstant(value:string):string{
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw new Error('Nhập thời điểm theo dạng YYYY-MM-DDTHH:mm, giờ Việt Nam.');
  const instant=new Date(`${value}:00+07:00`);
  if(!Number.isFinite(instant.getTime())||vietnamDateTimeInput(instant)!==value)throw new Error('Thời điểm không hợp lệ.');
  return instant.toISOString();
}
export function shippingCommandId():string{
  const crypto=globalThis.crypto;
  if(typeof crypto?.randomUUID==='function')return crypto.randomUUID();
  if(!crypto?.getRandomValues)throw new Error('Trình duyệt chưa hỗ trợ tạo mã giao dịch an toàn.');
  const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('');return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
