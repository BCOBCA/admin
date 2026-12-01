import { Text, View } from 'react-native';
import { money } from '../../features/dashboard';
import { financeLabels } from '../../features/finance';
import { useFinance } from '../../features/useFinance';
import { Panel, RequestState } from './FinanceUI';
import { f, FinanceMetric, FinanceSkeleton } from './FinanceAnalytics';

type Breakdown={id:string;orderCode:string;customerName:string;paymentMethod:string;merchandise:number;shopVoucher:number;platformVoucher:number;customerPaid:number;refundAmount:number;feeAdjustment:number;voucherAdjustment:number;shopAdjustment:number;currentShopDebt:number;shippingFee:number;originalFeeRate:number|null;fees:{kind:string;payer:string;amount:number;paid:number;platformCost:number;customerCost:number}[]};
function read(value:unknown):Breakdown{const v=value as Breakdown;if(!v||typeof v.id!=='string'||![v.merchandise,v.shopVoucher,v.platformVoucher,v.customerPaid,v.refundAmount,v.feeAdjustment,v.voucherAdjustment,v.shopAdjustment,v.currentShopDebt,v.shippingFee].every(Number.isFinite)||!(v.originalFeeRate===null||Number.isFinite(v.originalFeeRate))||!Array.isArray(v.fees)||!v.fees.every(x=>x&&Number.isFinite(x.amount)&&Number.isFinite(x.paid)&&Number.isFinite(x.platformCost)&&Number.isFinite(x.customerCost)&&typeof x.payer==='string'))throw new Error('Không đọc được phân bổ tài chính hoàn tiền.');return v;}
export function FinanceRefundBreakdown({id,revision,onRetry}:{id:string;revision:number;onRetry:()=>void}){
  const state=useFinance(`/admin/marketplace-finance/refunds/${id}/financial-breakdown`,read,revision),d=state.data;
  return <Panel title="Phân bổ tài chính và điều chỉnh">{state.loading?<FinanceSkeleton/>:<RequestState loading={false} error={state.error} onRetry={onRetry}/>}{d&&<>
    <Text style={f.caption}>{d.customerName||'Khách hàng'} · {financeLabels[d.paymentMethod]??d.paymentMethod} · Tỷ lệ phí gốc: {d.originalFeeRate===null?'Thiếu snapshot':`${(d.originalFeeRate*100).toLocaleString('vi-VN')}%`}</Text>
    <View style={f.grid}>{[['Giá trị hàng hóa',d.merchandise],['Voucher shop',d.shopVoucher],['Voucher sàn',d.platformVoucher],['Khách thực trả',d.customerPaid],['Yêu cầu hoàn khách',d.refundAmount],['Điều chỉnh phí sàn đã ghi',d.feeAdjustment],['Điều chỉnh voucher sàn đã ghi',d.voucherAdjustment],['Điều chỉnh quyền lợi shop đã ghi',d.shopAdjustment],['Công nợ hiện tại của shop',d.currentShopDebt],['Phí giao hàng theo đơn',d.shippingFee]].map(([label,value])=><FinanceMetric key={String(label)} label={String(label)} value={Number(value)}/>)}</View>
    <Text style={f.caption}>Dùng giá trị và phân bổ gốc của đơn. Điều chỉnh đã ghi có thể bằng 0 khi khoản hoàn chưa hoàn tất; công nợ hiện tại là số dư của shop, không mặc định toàn bộ thuộc yêu cầu này.</Text>
    {d.fees.map((fee,i)=><View key={i} style={f.between}><Text style={f.body}>{financeLabels[fee.kind]??fee.kind} · Bên thanh toán GHN: {({PLATFORM:'Sàn',SHOP:'Cửa hàng',CUSTOMER:'Khách hàng',CARRIER:'GHN',UNASSIGNED:'Chưa xác định'} as Record<string,string>)[fee.payer]??fee.payer}</Text><Text style={f.amount}>{money(fee.amount)} · đã trả/cấn trừ {money(fee.paid)} · Sàn chịu {money(fee.platformCost)} · Khách chịu {money(fee.customerCost)}</Text></View>)}
  </>}</Panel>;
}
