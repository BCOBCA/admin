import { toQR } from 'toqr';

export type CarrierBank = { bankBin:string;bankName:string;accountNumber:string;accountHolder:string;revision:string };
export type CodLine = { shipmentId:string;trackingCode:string;orderCode:string;codAmount:number };
export type CodDetail = { id:string;code:string;from:string;to:string;amount:number;status:'PENDING'|'CONFIRMED'|'CANCELLED';note:string;bank:CarrierBank;qrPayload:string;bankReference:string;createdAt:string;receivedAt:string|null;revision:string;lines:CodLine[];evidence:{id:string;fileName:string;contentType:string;sha256:string;uploadedBy:string;createdAt:string}[];history:{id:string;action:string;reason:string;actorAccountId:string;actorName:string;createdAt:string;evidenceId:string|null}[] };
export type CarrierPeriod = {openingCod:number;collectedCod:number;receivedCod:number;legacyCodOffset:number;closingCod:number;openingFees:number;chargedFees:number;paidFees:number;legacyFeeOffset:number;closingFees:number};
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const str=(v:unknown):v is string=>typeof v==='string';
const num=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const date=(v:unknown)=>str(v)&&Number.isFinite(Date.parse(v));
const invalid=()=>new Error('Dữ liệu đối soát COD không hợp lệ. Vui lòng tải lại.');
export function readCarrierBank(v:unknown):CarrierBank {
  if(!obj(v)||!['bankBin','bankName','accountNumber','accountHolder','revision'].every(k=>str(v[k])))throw invalid();return v as CarrierBank;
}
export function readCarrierPeriod(v:unknown):CarrierPeriod {
  if(!obj(v)||!['openingCod','collectedCod','receivedCod','legacyCodOffset','closingCod','openingFees','chargedFees','paidFees','legacyFeeOffset','closingFees'].every(k=>num(v[k])))throw invalid();return v as CarrierPeriod;
}
export function readCodDetail(v:unknown):CodDetail {
  if(!obj(v)||!['id','code','from','to','note','qrPayload','bankReference','revision'].every(k=>str(v[k]))||!num(v.amount)||v.amount<=0
    ||!['PENDING','CONFIRMED','CANCELLED'].includes(String(v.status))||!date(v.createdAt)||(v.receivedAt!==null&&!date(v.receivedAt))
    ||!Array.isArray(v.lines)||!v.lines.every(l=>obj(l)&&str(l.shipmentId)&&str(l.trackingCode)&&str(l.orderCode)&&num(l.codAmount)&&l.codAmount>0)
    ||!Array.isArray(v.evidence)||!v.evidence.every(e=>obj(e)&&str(e.id)&&str(e.fileName)&&str(e.contentType)&&str(e.sha256)&&date(e.createdAt))
    ||!Array.isArray(v.history)||!v.history.every(h=>obj(h)&&str(h.id)&&str(h.action)&&str(h.reason)&&str(h.actorAccountId)&&str(h.actorName)&&date(h.createdAt)))throw invalid();
  readCarrierBank(v.bank);return v as CodDetail;
}
export function qrMatrix(payload:string) {
  const modules=toQR(payload,0),size=Math.sqrt(modules.length);
  if(!Number.isInteger(size)||size<21)throw new Error('Không tạo được QR.');
  let path='';for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(modules[y*size+x])path+=`M${x+4},${y+4}h1v1h-1z`;
  return {path,size:size+8};
}
export function codQrSvg(detail:CodDetail) {
  const {path,size}=qrMatrix(detail.qrPayload);
  const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
  const lines=['YEU CAU CHUYEN COD GHN',detail.code,detail.bank.bankName,detail.bank.accountNumber,detail.bank.accountHolder,
    `${detail.amount.toLocaleString('vi-VN')} VND`,`Noi dung: ${detail.code}`,`${detail.from} - ${detail.to}`];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="850" viewBox="0 0 640 850"><rect width="640" height="850" fill="white"/><svg x="70" y="20" width="500" height="500" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><path d="${path}" fill="black"/></svg>${lines.map((l,i)=>`<text x="320" y="${550+i*35}" text-anchor="middle" font-family="Arial,sans-serif" font-size="${i===5?26:19}" fill="#111">${escape(l)}</text>`).join('')}</svg>`;
}
export const codActions:Record<string,string>={RECEIPT_RECORDED:'Ghi nhận khoản COD thực nhận',CREATED:'Tạo yêu cầu nhận COD trước đây',QR_EXPORTED:'Xuất mã QR trước đây',EVIDENCE_ADDED:'Đính kèm chứng từ',EVIDENCE_VIEWED:'Xem chứng từ',CONFIRMED:'Xác nhận tiền đã về',CANCELLED:'Hủy yêu cầu'};

export type FeePaymentDetail={id:string;from:string;to:string;amount:number;bankReference:string;paidAt:string;reason:string;fileName:string;actorAccountId:string;actorName:string;createdAt:string;lines:{chargeId:string;trackingCode:string;kind:string;amount:number}[]};
export function readFeePayment(v:unknown):FeePaymentDetail {
  if(!obj(v)||!['id','from','to','bankReference','reason','fileName','actorAccountId','actorName'].every(k=>str(v[k]))||!num(v.amount)||v.amount<=0||!date(v.paidAt)||!date(v.createdAt)||!Array.isArray(v.lines)||!v.lines.length||!v.lines.every(l=>obj(l)&&str(l.chargeId)&&str(l.trackingCode)&&str(l.kind)&&num(l.amount)&&l.amount>0)||v.lines.reduce((sum,l)=>sum+l.amount,0)!==v.amount)throw invalid();
  return v as FeePaymentDetail;
}
