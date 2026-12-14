import { withdrawalBanks } from '../data/withdrawal-banks.ts';

export type UserWithdrawal = { id: string; amount: number; feeAmount: number; netAmount: number; bankName: string; accountNumber: string; accountHolder: string; status: string; transactionReference: string; requestedAt: string; processedAt: string | null; confirmedAt: string | null; bankConfirmedAt?: string | null; canProcessPayout?: boolean; rejectionReason: string; hasProof: boolean; userName: string; userEmail: string };
export type WithdrawalPage = { items: UserWithdrawal[]; totalItems: number; page: number; pageSize: number; totalPages: number };
export type BankDetails = { bankName: string; accountNumber: string; accountHolder: string };
export type Receipt = { imageBase64: string; contentType: string; uploadedAt?: string; bankConfirmedAt?: string | null };
export const withdrawalLabels: Record<string,string> = { PENDING:'Chờ xác nhận', APPROVED:'Đã xác nhận', PAID:'Hoàn thành', REJECTED:'Đã từ chối' };
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function readWithdrawals(value:unknown):WithdrawalPage {
  if(!object(value)||!Array.isArray(value.items)||!['totalItems','page','pageSize','totalPages'].every(k=>Number.isInteger(value[k])&&Number(value[k])>=0)
    || !value.items.every(v=>object(v)&&['id','bankName','accountNumber','accountHolder','status','transactionReference','requestedAt','rejectionReason','userName','userEmail'].every(k=>typeof v[k]==='string')
      && !!withdrawalLabels[String(v.status)] && ['amount','feeAmount','netAmount'].every(k=>typeof v[k]==='number'&&Number.isFinite(v[k])&&Number(v[k])>=0)&&typeof v.hasProof==='boolean'
      &&(v.canProcessPayout===undefined||typeof v.canProcessPayout==='boolean')&&(v.bankConfirmedAt==null||typeof v.bankConfirmedAt==='string'))) throw new Error('Dữ liệu yêu cầu rút tiền không hợp lệ.');
  return value as WithdrawalPage;
}
export function readBankDetails(value:unknown):BankDetails {
  if(!object(value)||!['bankName','accountNumber','accountHolder'].every(k=>typeof value[k]==='string'&&String(value[k]).length>0)||!/^\d{6,34}$/.test(String(value.accountNumber)))throw new Error('Thông tin ngân hàng chưa đầy đủ.');
  return value as BankDetails;
}
export function readWithdrawalProof(value:unknown):Receipt {
  if(!object(value)||!['image/png','image/jpeg','image/webp'].includes(String(value.contentType))||typeof value.imageBase64!=='string'||value.imageBase64.length<32||value.imageBase64.length>6990508||!/^[A-Za-z0-9+/]+={0,2}$/.test(value.imageBase64))throw new Error('Ảnh chứng từ không hợp lệ.');
  return value as Receipt;
}
export function readReceiptFile(file:File):Promise<Receipt> {
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5242880||file.size<32)return Promise.reject(new Error('Chọn ảnh JPG, PNG hoặc WebP từ 32 byte đến 5 MB.'));
  return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('Không đọc được ảnh. Vui lòng chọn lại.'));reader.onload=()=>{
    try{resolve(readWithdrawalProof({imageBase64:String(reader.result).split(',')[1],contentType:file.type}));}catch(error){reject(error);}
  };reader.readAsDataURL(file);});
}
export function withdrawalConfirmationTime(value:string) {
  return new Date(new Date(value).getTime()+7*60*60*1000).toISOString().slice(0,19).replace('T',' ');
}
export function canCompleteWithdrawal(item:Pick<UserWithdrawal,'status'|'hasProof'|'canProcessPayout'>,reference:string,busy:boolean){return !busy&&item.status==='APPROVED'&&item.canProcessPayout===true&&item.hasProof&&reference.trim().length>0&&reference.trim().length<=150;}
export function canRejectWithdrawal(item:Pick<UserWithdrawal,'status'|'hasProof'|'canProcessPayout'>){return !item.hasProof&&(item.status==='PENDING'||item.status==='APPROVED'&&item.canProcessPayout===true);}
export function rejectionInput(reason:string,bankPaymentFailedVerified=false){reason=reason.trim();if(!reason||reason.length>1000)throw new Error('Nhập lý do từ chối từ 1 đến 1000 ký tự.');return{status:'REJECTED',rejectionReason:reason,...(bankPaymentFailedVerified?{bankPaymentFailedVerified:true}:{})};}
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/[^a-z0-9]/g,'');
const tlv=(tag:string,value:string)=>tag+String(value.length).padStart(2,'0')+value;
// NAPAS QR IBFT to account: 38 = GUID + BIN/account + QRIBFTTA; CRC-16/CCITT-FALSE.
// Generated locally. The recipient and receipt never go to a public QR-image API.
export function withdrawalQR(bank:BankDetails,netAmount:number,id:string):string|null {
  const entry=withdrawalBanks.find(b=>[b.code,b.shortName,b.name,b.bin].some(s=>normalize(s)===normalize(bank.bankName)));
  if(!entry||!/^\d{6}$/.test(entry.bin)||!/^\d{6,19}$/.test(bank.accountNumber)||!Number.isFinite(netAmount)||netAmount<=0)return null;
  const amount=(Math.round(netAmount*100)/100).toFixed(2).replace(/\.00$/,'');
  const recipient=tlv('00',entry.bin)+tlv('01',bank.accountNumber);
  const payload=tlv('00','01')+tlv('01','12')+tlv('38',tlv('00','A000000727')+tlv('01',recipient)+tlv('02','QRIBFTTA'))+tlv('53','704')+tlv('54',amount)+tlv('58','VN')+tlv('62',tlv('08','RUT '+id.replace(/[^a-z0-9]/gi,'').slice(0,20)))+'6304';
  return payload+vietqrChecksum(payload);
}
export function vietqrChecksum(payload:string){let crc=0xffff;for(const c of payload){crc^=c.charCodeAt(0)<<8;for(let n=0;n<8;n++)crc=crc&0x8000?(crc<<1)^0x1021:crc<<1;crc&=0xffff;}return crc.toString(16).toUpperCase().padStart(4,'0');}
