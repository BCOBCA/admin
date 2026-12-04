import { vietnamInputToInstant } from './shipping-liability.ts';

export const shippingConclusionChoices=[
  {key:'UNDETERMINED',label:'Chưa đủ căn cứ xác định lỗi'},
  {key:'SUCCESS',label:'Đơn đã giao hợp lệ, giữ phân bổ theo voucher'},
  {key:'SHOP_FAULT',label:'Shop gửi sai, thiếu, hàng lỗi hoặc lỗi đóng gói'},
  {key:'PLATFORM_FAULT',label:'Lỗi hệ thống hoặc vận hành của sàn'},
  {key:'CUSTOMER_REFUSAL',label:'Khách từ chối nhận, sàn chịu phí thực tế'},
  {key:'CUSTOMER_UNREACHABLE',label:'Không liên hệ được khách, sàn chịu phí thực tế'},
  {key:'CUSTOMER_CHANGE_IN_TRANSIT',label:'Khách đổi ý khi đang giao, sàn chịu phí thực tế'},
  {key:'CUSTOMER_CHANGE_AFTER_DELIVERY',label:'Khách đổi ý sau nhận, đủ điều kiện trả hàng'},
  {key:'CARRIER_INCIDENT',label:'GHN mất/hỏng hàng, chờ xử lý theo hợp đồng'},
] as const;
export type ShippingConclusionDraft={cause:string;evidence:string;version:string;publication:string;publishedAt:string;disclosure:string;disclosedAt:string};
export const emptyShippingConclusion=():ShippingConclusionDraft=>({cause:'UNDETERMINED',evidence:'',version:'',publication:'',publishedAt:'',disclosure:'',disclosedAt:''});
export function shippingConclusionBody(draft:ShippingConclusionDraft,caseId:string){
  if(!shippingConclusionChoices.some(c=>c.key===draft.cause))throw new Error('Chọn nguyên nhân đã được xác minh trong hồ sơ.');
  const evidenceReference=draft.evidence.trim()||`CASE:${caseId}`;
  if(evidenceReference.length>150)throw new Error('Mã chứng từ tối đa 150 ký tự.');
  let customerPolicy=null;
  if(draft.cause==='CUSTOMER_CHANGE_AFTER_DELIVERY'){
    if([draft.version,draft.publication,draft.publishedAt,draft.disclosure,draft.disclosedAt].some(v=>!v.trim()))
      throw new Error('Cần chính sách đã công bố và bằng chứng khách được thông báo trước yêu cầu trả hàng.');
    if([draft.version,draft.publication,draft.disclosure].some(v=>v.trim().length>150))throw new Error('Tham chiếu chính sách tối đa 150 ký tự.');
    const publishedAt=vietnamInputToInstant(draft.publishedAt),disclosedAt=vietnamInputToInstant(draft.disclosedAt);
    if(disclosedAt<publishedAt)throw new Error('Thời điểm thông báo phải sau khi chính sách được công bố.');
    customerPolicy={version:draft.version.trim(),publicationReference:draft.publication.trim(),publishedAt,disclosureReference:draft.disclosure.trim(),disclosedAt};
  }
  return {cause:draft.cause,evidenceReference,customerPolicy};
}
export type ShippingConclusion={id:string;cause:string;evidenceReference:string;concludedAt:string};
export function readShippingConclusion(value:unknown):ShippingConclusion|null{
  if(value===null)return null;
  if(!value||typeof value!=='object')throw new Error('Không đọc được kết luận trách nhiệm phí.');
  const v=value as Record<string,unknown>;
  if(['id','cause','evidenceReference','concludedAt'].some(k=>typeof v[k]!=='string')||!Number.isFinite(Date.parse(v.concludedAt as string)))throw new Error('Không đọc được kết luận trách nhiệm phí.');
  return value as ShippingConclusion;
}
