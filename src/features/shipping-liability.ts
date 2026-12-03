export type ShippingHistory={id:string;previousEventId:string|null;kind:string;reference:string;amount:number;platformCost:number;shopLiability:number;customerLiability:number;unassignedLiability:number;carrierLiability:number;customerRecoveryAmount:number;occurredAt:string;createdAt:string;cause:string;caseType:string;caseId:string|null;evidenceReference:string;detailsJson:string};
export type ShippingCase={id:string;type:string;description:string;status:string;mode:string;createdAt:string;refundAmount:number|null;customerRefundAmount:number|null};
export type ShippingDetail={id:string;shipmentId:string;orderId:string;kind:string;reference:string;asOf:string;actualConfirmed:boolean;amount:number;estimatedAmount:number;platformCost:number;shopLiability:number;customerLiability:number;unassignedLiability:number;carrierLiability:number;paid:number;offset:number;carrierPayable:number;carrierRefundReceivable:number;shopRecovered:number;shopDebt:number|null;customerDeductionReserved:number;customerRecovered:number;customerRemaining:number;customerRefundDue:number;originalCustomerShippingPaid:number;originalShippingRefundReserved:number;originalShippingRefundPaid:number;history:ShippingHistory[];cases:ShippingCase[]};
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
