export type BankAccount={id:string;ownerAccountId:string;storeId:string|null;purpose:'SHOP_WITHDRAWAL'|'CUSTOMER_REFUND';bankName:string;maskedAccountNumber:string;status:'PENDING'|'VERIFIED'|'REJECTED'|'REVOKED';reviewReason:string;createdAt:string;verifiedAt:string|null;revision:string;verificationProofId:string|null;verifiedByAccountId:string|null};
export type Transfer={id:string;subjectType:'WITHDRAWAL'|'REFUND';subjectId:string;ownerAccountId:string;bankAccountId:string|null;bankName:string;maskedAccountNumber:string;amount:number;expectedCashAmount:number;actualCashAmount:number|null;roundingDifference:number|null;status:'PROCESSING'|'UNKNOWN'|'VERIFIED_FAILED'|'SUCCEEDED';bankReference:string;executedAt:string|null;createdAt:string;checkedAt:string|null;preparedByAccountId:string;checkedByAccountId:string|null;proofId:string|null;reason:string;revision:string};
export type TransferContext={ownerAccountId:string;storeId:string|null;purpose:'SHOP_WITHDRAWAL'|'CUSTOMER_REFUND';bookAmount:number;expectedCashAmount:number;status:string};
export type FinancialProof={fileName:string;contentType:string;content:string};
export type FinancialEvent={id:string;actorAccountId:string|null;actorName:string;action:string;reason:string;createdAt:string};
export type BankDetails={bankName:string;accountNumber:string;accountHolder:string};
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const str=(v:unknown):v is string=>typeof v==='string';
const nullableId=(v:unknown)=>v===null||str(v)&&!!v;
const num=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const date=(v:unknown)=>str(v)&&Number.isFinite(Date.parse(v));
const nullableDate=(v:unknown)=>v===null||date(v);
const cash=(v:unknown)=>num(v)&&Number.isSafeInteger(v)&&v>=0;
const invalid=()=>new Error('Dữ liệu tài khoản hoặc lần chuyển tiền không hợp lệ. Vui lòng tải lại.');
function bank(v:unknown):v is BankAccount{
  return obj(v)&&['id','ownerAccountId','bankName','maskedAccountNumber','reviewReason','revision'].every(k=>str(v[k]))&&nullableId(v.storeId)&&date(v.createdAt)&&nullableDate(v.verifiedAt)&&nullableId(v.verificationProofId)&&nullableId(v.verifiedByAccountId)
    &&['PENDING','VERIFIED','REJECTED','REVOKED'].includes(String(v.status))&&(v.purpose==='SHOP_WITHDRAWAL'&&v.storeId!==null||v.purpose==='CUSTOMER_REFUND'&&v.storeId===null)
    &&(v.status!=='VERIFIED'||v.verificationProofId!==null&&v.verifiedByAccountId!==null&&v.verifiedAt!==null);
}
export function readBankAccounts(value:unknown):BankAccount[]{if(!Array.isArray(value)||!value.every(bank))throw invalid();return value;}
export function readBankAccount(value:unknown):BankAccount{if(!bank(value))throw invalid();return value;}
export function readTransferHistory(value:unknown):Transfer[]{
  if(!Array.isArray(value)||!value.every(v=>obj(v)&&['id','subjectId','ownerAccountId','bankName','maskedAccountNumber','bankReference','preparedByAccountId','reason','revision'].every(k=>str(v[k]))&&['WITHDRAWAL','REFUND'].includes(String(v.subjectType))
    &&nullableId(v.bankAccountId)&&nullableId(v.proofId)&&nullableId(v.checkedByAccountId)&&date(v.createdAt)&&nullableDate(v.checkedAt)&&nullableDate(v.executedAt)&&num(v.amount)&&v.amount>0&&cash(v.expectedCashAmount)&&(v.expectedCashAmount===0||v.bankAccountId!==null)
    &&['PROCESSING','UNKNOWN','VERIFIED_FAILED','SUCCEEDED'].includes(String(v.status))
    &&(v.status==='SUCCEEDED'?cash(v.actualCashAmount)&&v.actualCashAmount===v.expectedCashAmount&&num(v.roundingDifference)&&Math.abs(v.amount-Number(v.actualCashAmount)-v.roundingDifference)<.005&&v.executedAt!==null&&v.checkedAt!==null&&v.checkedByAccountId!==null&&!!v.bankReference&&(v.actualCashAmount===0||v.proofId!==null):v.actualCashAmount===null&&v.roundingDifference===null)
    &&(v.status!=='VERIFIED_FAILED'||v.proofId!==null&&v.checkedAt!==null&&v.checkedByAccountId!==null)))throw invalid();
  return value as Transfer[];
}
export function readTransferContext(value:unknown):TransferContext{
  const v=value;if(!obj(v)||!str(v.ownerAccountId)||!nullableId(v.storeId)||!str(v.status)||!num(v.bookAmount)||v.bookAmount<0||!cash(v.expectedCashAmount)||(v.purpose!=='SHOP_WITHDRAWAL'&&v.purpose!=='CUSTOMER_REFUND')||(v.purpose==='SHOP_WITHDRAWAL'&&v.storeId===null)||(v.purpose==='CUSTOMER_REFUND'&&v.storeId!==null))throw invalid();return v as TransferContext;
}
export function readFinancialEvents(value:unknown):FinancialEvent[]{if(!Array.isArray(value)||!value.every(v=>obj(v)&&['id','actorName','action','reason'].every(k=>str(v[k]))&&nullableId(v.actorAccountId)&&date(v.createdAt)))throw invalid();return value as FinancialEvent[];}
export function readFinancialProof(value:unknown):FinancialProof{
  const v=value;if(!obj(v)||!str(v.fileName)||!['image/png','image/jpeg','image/webp'].includes(String(v.contentType))||!str(v.content)||!v.content||v.content.length>7*1024*1024||!/^[A-Za-z0-9+/]+={0,2}$/.test(v.content))throw invalid();return v as FinancialProof;
}
export function readBankDetails(value:unknown):BankDetails{if(!obj(value)||!['bankName','accountNumber','accountHolder'].every(k=>str(value[k])))throw invalid();return value as BankDetails;}
export const bankingLabels:Record<string,string>={PENDING:'Chờ xác minh',VERIFIED:'Đã xác minh',REJECTED:'Không chấp nhận',REVOKED:'Ngừng sử dụng',PROCESSING:'Đang xử lý chuyển tiền',UNKNOWN:'Chưa rõ kết quả ngân hàng',VERIFIED_FAILED:'Đã xác minh chuyển thất bại',SUCCEEDED:'Đã hoàn tất',REQUEST_BANK_VERIFICATION:'Đăng ký tài khoản thụ hưởng',REGISTER_REQUESTED_WITHDRAWAL_BANK:'Đăng ký từ thông tin yêu cầu rút',BANK_VERIFIED:'Xác minh tài khoản',BANK_REJECTED:'Từ chối xác minh',BANK_REVOKED:'Ngừng sử dụng tài khoản',VIEW_BANK_DETAILS:'Xem thông tin ngân hàng',VIEW_FINANCIAL_PROOF:'Xem chứng từ',PREPARE_BANK_TRANSFER:'Chuẩn bị lần chuyển tiền',BANK_TRANSFER_UNKNOWN:'Ghi nhận chưa rõ kết quả',BANK_TRANSFER_SUCCEEDED:'Xác nhận kết quả thành công',BANK_TRANSFER_VERIFIED_FAILED:'Xác nhận thất bại sau đối chiếu'};
