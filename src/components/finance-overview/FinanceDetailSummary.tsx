import { Text, View } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Equal, Wallet } from 'lucide-react-native';
import { money } from '../../features/dashboard';
import { financePaymentSummary } from '../../features/finance-detail';
import type { FinanceOverviewData } from '../../features/finance-overview';
import { v, green, red } from './FinanceOverviewUI';

export function FinanceDetailSummary({section,data}:{section:string;data:FinanceOverviewData}){
  const payment=financePaymentSummary(section,data.overview.period),p=data.overview.period,b=data.overview.balances,f=data.performance;
  const economic=['ECONOMICS','REVENUE','COSTS','VOUCHER_COST'].includes(section);
  const metrics:{label:string;amount:number;kind:'in'|'out'|'net'}[]=payment?[
    {label:'Tiền khách đã thanh toán trong kỳ',amount:payment.gross,kind:'in'},
    {label:'Tiền đã hoàn cho khách trong kỳ',amount:payment.refunded,kind:'out'},
    {label:'Sau khi trừ tiền đã hoàn',amount:payment.net,kind:'net'},
  ]:economic?[
    {label:'Phí sàn đã quyết toán',amount:f.revenueNet,kind:'in'},
    {label:'Chi phí sàn đã ghi nhận',amount:f.totalRecordedCost,kind:'out'},
    {label:'Chênh lệch phí sàn và chi phí',amount:f.operatingResult,kind:'net'},
  ]:section==='CASH'?[
    {label:'Tiền thực nhận trong kỳ',amount:p.cashIncoming,kind:'in'},
    {label:'Tiền thực chi trong kỳ',amount:p.cashOutgoing,kind:'out'},
    {label:'Chênh lệch dòng tiền',amount:p.cashNet,kind:'net'},
  ]:section==='STORES'?[
    {label:'Tiền chờ quyết toán',amount:b.shopPending,kind:'in'},
    {label:'Đã quyết toán vào ví trong kỳ',amount:p.shopSettled,kind:'out'},
    {label:'Đã chuyển khoản trong kỳ',amount:p.shopPaid,kind:'net'},
  ]:[];
  if(!metrics.length)return null;
  return <View style={{gap:10}}>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>{metrics.map(metric=>{
      const color=metric.kind==='net'?(metric.amount<0?red:green):metric.kind==='out'?'#C77823':red;
      const Icon=metric.kind==='net'?Equal:metric.kind==='out'?ArrowUpRight:section==='CASH'?ArrowDownLeft:Wallet;
      return <View key={metric.label} style={{flexGrow:1,flexBasis:220,minWidth:0,padding:16,borderRadius:12,borderWidth:1,borderColor:metric.kind==='net'?(metric.amount<0?'#F4DDE1':'#DDEEE4'):'#E9ECF3',backgroundColor:metric.kind==='net'?(metric.amount<0?'#FFF3F4':'#F2FAF5'):'#FFF',gap:12}}>
        <View style={[v.row,{alignItems:'flex-start'}]}><View style={{width:30,height:30,borderRadius:8,backgroundColor:'#F6F7FA',alignItems:'center',justifyContent:'center'}}><Icon size={17} color={color}/></View><Text style={[v.label,{flex:1}]}>{metric.label}</Text></View>
        <Text style={{fontSize:24,lineHeight:32,fontWeight:'700',color:metric.kind==='net'?color:'#171B24',fontVariant:['tabular-nums']}}>{money(metric.amount)}</Text>
      </View>;
    })}</View>
    {(payment||economic)&&<Text style={[v.muted,{paddingHorizontal:2}]}>{payment?'Lấy tiền khách thanh toán trừ tiền đã hoàn trong cùng kỳ. Tiền hoàn có thể thuộc đơn kỳ trước; kết quả có thể âm và không phải doanh thu hay số dư ngân hàng.':'Phí sàn theo ngày quyết toán; chi phí theo ngày ghi nhận nghĩa vụ. Chênh lệch chưa phải lợi nhuận ròng.'} Các số tổng hợp áp dụng cho cả kỳ; bộ lọc bên dưới chỉ lọc danh sách.</Text>}
  </View>;
}
