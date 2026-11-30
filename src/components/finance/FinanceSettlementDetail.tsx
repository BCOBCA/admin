import { Text,View } from 'react-native';
import { financeLabels,type FinanceRecord } from '../../features/finance';
import { money } from '../../features/dashboard';
import { useFinance } from '../../features/useFinance';
import { Panel,RequestState,s,time } from './FinanceUI';

type Detail={record:FinanceRecord;paymentMethod:string;paymentStatus:string;originalGross:number;refundedGross:number;shopCharges:number;netAfterCharges:number;deliveredAt:string|null;protectionExpiresAt:string|null;settledAt:string|null;history:{id:string;action:string;reason:string;actorName:string;createdAt:string}[]};
function read(value:unknown):Detail{
  const v=value as Detail;
  if(!v||!v.record||typeof v.paymentMethod!=='string'||typeof v.paymentStatus!=='string'||![v.originalGross,v.refundedGross,v.shopCharges,v.netAfterCharges,v.record.amount,v.record.feeAmount,v.record.secondaryAmount].every(Number.isFinite)||![v.deliveredAt,v.protectionExpiresAt,v.settledAt].every(d=>d===null||typeof d==='string'&&Number.isFinite(Date.parse(d)))||!Array.isArray(v.history)||!v.history.every(e=>e&&typeof e.id==='string'&&typeof e.reason==='string'&&Number.isFinite(Date.parse(e.createdAt))))throw new Error('Không đọc được chi tiết quyết toán.');return v;
}
export function FinanceSettlementDetail({id,revision,onRetry}:{id:string;revision:number;onRetry:()=>void}){
  const state=useFinance(`/admin/marketplace-finance/settlements/${id}`,read,revision),d=state.data;
  return <Panel title="Cách tính và thời hạn quyết toán"><RequestState loading={state.loading} error={state.error} onRetry={onRetry}/>{d&&<>
    <View style={s.row}>{[['Phương thức',financeLabels[d.paymentMethod]??d.paymentMethod],['Khách thanh toán',financeLabels[d.paymentStatus==='PAID'?'CUSTOMER_PAID':d.paymentStatus]??d.paymentStatus],['Giao thành công',d.deliveredAt?time(d.deliveredAt):'Chưa xác định'],['Hết 168 giờ bảo vệ',d.protectionExpiresAt?time(d.protectionExpiresAt):'Chưa xác định'],['Đã cộng số dư',d.settledAt?time(d.settledAt):'Chưa cộng']].map(([label,value])=><View key={label} style={s.field}><Text style={s.small}>{label}</Text><Text style={s.body}>{value}</Text></View>)}</View>
    {([['Tiền hàng và trợ giá sàn ban đầu',d.originalGross],['Tiền hàng và trợ giá đã đảo do hoàn',-d.refundedGross],['Giá trị còn lại',d.record.secondaryAmount],['Phí sàn còn ghi nhận',-d.record.feeAmount],['Khoản quyết toán cho shop',d.record.amount],['Phí vận chuyển shop chịu (ghi riêng vào ví)',-d.shopCharges],['Giá trị sau các phí trên',d.netAfterCharges]] as const).map(([label,value])=><View key={label} style={s.between}><Text style={s.body}>{label}</Text><Text style={[s.body,{fontWeight:'600'}]}>{money(value)}</Text></View>)}
    <Text style={s.muted}>Phí shop chịu được ghi riêng để tránh trừ hai lần. Số dư khả dụng còn phụ thuộc công nợ, khoản giữ và các yêu cầu rút. GHN chuyển COD được đối soát riêng, không làm cộng lại quyết toán.</Text>
    {d.history.map(e=><View key={e.id} style={{gap:4}}><Text style={s.small}>{time(e.createdAt)} · {e.actorName||'Hệ thống'} · {financeLabels[e.action]??e.action}</Text><Text style={s.body}>{e.reason}</Text></View>)}
  </>}</Panel>;
}
