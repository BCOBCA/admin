export type ReferralFinanceRow={id:string;type:string;occurredAt:string;month:string;periodId:string;grantId:string;rewardType:string;voucherId:string;voucherCode:string;faceValue:number;expenseAmount:number;orderId:string|null;orderCode:string|null;sourceReference:string;periodType?:string};
export type ReferralFinanceReport={from:string;to:string;asOf:string;totals:{issuedCount:number;issuedFaceValue:number;usedSubsidy:number;refundedSubsidy:number;netExpense:number;expiredUnusedCount:number;expiredUnusedFaceValue:number;outstandingCount:number;outstandingFaceValue:number;unallocatedExpense:number;heldUnusedCount:number;heldUnusedFaceValue:number};rows:{items:ReferralFinanceRow[];page:number;pageSize:number;totalItems:number;totalPages:number};warnings:string[]};
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const number=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value);
export function readReferralFinance(value:unknown):ReferralFinanceReport{
  if(!object(value)||!object(value.totals)||!object(value.rows)||!Array.isArray(value.rows.items)||!Array.isArray(value.warnings)
    ||!['from','to','asOf'].every(key=>typeof value[key]==='string'&&Number.isFinite(Date.parse(value[key] as string)))
    ||!['issuedCount','issuedFaceValue','usedSubsidy','refundedSubsidy','netExpense','expiredUnusedCount','expiredUnusedFaceValue','outstandingCount','outstandingFaceValue','unallocatedExpense','heldUnusedCount','heldUnusedFaceValue'].every(key=>number((value.totals as Record<string,unknown>)[key]))
    ||!['page','pageSize','totalItems','totalPages'].every(key=>number((value.rows as Record<string,unknown>)[key]))
    ||!value.warnings.every(w=>typeof w==='string')||!value.rows.items.every(row=>object(row)&&['id','type','occurredAt','month','periodId','grantId','rewardType','voucherId','voucherCode','sourceReference'].every(key=>typeof row[key]==='string')&&number(row.faceValue)&&number(row.expenseAmount)&&(row.periodType===undefined||typeof row.periodType==='string'&&['LEGACY_MONTHLY','ANNUAL_RANK','MONTHLY_TOP'].includes(row.periodType))))throw new Error('Dữ liệu tài chính thưởng giới thiệu không hợp lệ.');
  return value as ReferralFinanceReport;
}
export const referralFinanceLabels:Record<string,string>={ISSUED:'Đã cấp voucher',USED_SUBSIDY:'Đã sử dụng',REFUND_REVERSAL:'Hoàn nhập chi phí',EXPIRED_UNUSED:'Hết hạn chưa dùng'};
export function referralFinanceRewardLabel(row:Pick<ReferralFinanceRow,'periodType'|'rewardType'>):string{
  const kind=row.periodType??(['ANNUAL_RANK','MONTHLY_TOP'].includes(row.rewardType)?row.rewardType:'LEGACY_MONTHLY');
  if(kind==='ANNUAL_RANK')return 'Thưởng hạng năm';
  if(kind==='MONTHLY_TOP')return 'Thưởng Top tháng';
  return row.rewardType==='RANK'?'Thưởng hạng theo kỳ cũ':row.rewardType==='LEADERBOARD'?'Thưởng Top theo kỳ cũ':'Thưởng theo kỳ cũ';
}
