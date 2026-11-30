import { Text, View, useWindowDimensions } from 'react-native';
import { money } from '../../features/dashboard';
import type { FinanceOverview as Overview, FinanceRecord } from '../../features/finance';
import { Action, FinanceRows, Panel, s, time } from './FinanceUI';
import { FinanceCashTotals } from './FinanceCash';
import { FinanceTrend } from './FinanceCharts';

export function FinanceOverview({data,onPayments,onCash,onShops,onCarrier,onSettlement,onSelect}:{data:Overview;onPayments:()=>void;onCash:()=>void;onShops:()=>void;onCarrier:()=>void;onSettlement:()=>void;onSelect:(row:FinanceRecord)=>void}){
  const {width}=useWindowDimensions(),p=data.period,b=data.balances;
  const column={flexGrow:1,flexBasis:width<900?'100%' as const:380,minWidth:0};
  return <View style={{gap:16}}>
    <View style={[s.row,{alignItems:'stretch',gap:16}]}>
      <View style={column}><Panel title="Khách đã thanh toán" action={<Action title="Xem thanh toán" onPress={onPayments}/>}>
        <Text style={{fontSize:30,lineHeight:40,fontWeight:'700',color:'#252733'}}>{money(p.customerPaid)}</Text>
        <Fact label="Thanh toán online" value={p.onlinePaid}/><Fact label="COD có xác nhận thu hộ" value={p.codPaidConfirmed}/>
        {p.codPaidUnverified>0&&<View style={{backgroundColor:'#FFF7E8',padding:12,borderRadius:7,gap:5}}><Fact label="COD cần kiểm tra dữ liệu gốc" value={p.codPaidUnverified}/><Text style={[s.small,{color:'#986414'}]}>{p.codPaidUnverifiedCount} đơn được ghi đã thanh toán nhưng thiếu xác nhận thu COD. Khoản này chưa được tính là tiền sàn thực nhận.</Text></View>}
        <Text style={s.small}>Tính theo ngày khách thanh toán. Xác nhận thu COD và tiền GHN chuyển về được theo dõi riêng.</Text>
      </Panel></View>
      <View style={column}><Panel title="Tiền thực tế qua tài khoản sàn" action={<Action title="Xem thu chi" onPress={onCash}/>}>
        <FinanceCashTotals value={{incoming:p.cashIncoming,outgoing:p.cashOutgoing,net:p.cashNet,count:0}}/>
        <Text style={s.small}>Gồm khoản nhận COD, online, bồi thường và các khoản đã chi thực tế. Cộng số dư và giữ tiền ví là bút toán nội bộ.</Text>
      </Panel></View>
    </View>
    <View style={[s.row,{alignItems:'stretch',gap:16}]}>
      <View style={column}><Panel title="Các khoản còn phải thu, phải trả" action={<Action title="Đối soát GHN" onPress={onCarrier}/>}>
        <Fact label="COD chờ GHN chuyển về" value={b.codReceivable}/><Fact label="Phí vận chuyển cần thanh toán" value={b.carrierPayable}/><Fact label="Tiền khách đang chờ hoàn" value={b.refundPending}/><Fact label="Tiền shop còn nợ sàn" value={b.shopDebt}/><Fact label="Bồi thường đang chờ nhận" value={b.compensationPending}/>
        <Text style={s.small}>COD chuyển đủ theo kỳ; phí GHN thanh toán riêng. Số dư gồm các khoản chuyển tiếp từ kỳ trước.</Text>
      </Panel></View>
      <View style={column}><Panel title="Quyết toán và số dư cửa hàng" action={<Action title="Xem cửa hàng" onPress={onShops}/>}>
        <Fact label="Khả dụng để rút" value={b.shopAvailable} color="#22834B"/><Fact label="Tiền shop đang yêu cầu rút" value={b.withdrawalReserved}/><Fact label="Tiền chờ quyết toán" value={b.shopPending}/><Fact label="Tiền giữ do khiếu nại" value={b.shopDisputed}/><Fact label="Tiền đã quyết toán cho shop trong kỳ" value={p.shopSettled}/>
        <Text style={s.small}>Tiền tranh chấp có thể nằm trong khoản chờ quyết toán hoặc khoản đã tạm giữ; không cộng các mục này thành tổng tiền. Chốt đến {time(data.asOf)}.</Text>
        <Action title="Kiểm tra đơn chờ quyết toán" onPress={onSettlement}/>
      </Panel></View>
    </View>
    <Panel title="Doanh thu và chi phí của sàn"><View style={[s.row,{alignItems:'stretch',gap:24}]}>
      <View style={column}><Fact label="Doanh thu phí sàn" value={p.platformFee} color="#22834B"/><Fact label="Trợ giá voucher sàn cho shop" value={p.platformVoucherSubsidy}/><Fact label="Chi phí vận chuyển sàn chịu" value={p.platformShippingCost}/><Fact label="Chênh lệch làm tròn tăng thu" value={p.roundingGain}/><Fact label="Chênh lệch làm tròn tăng chi" value={p.roundingCost}/></View>
      <View style={column}><Fact label="Đã chi tiền cho shop" value={p.shopPaid}/><Fact label="Đã hoàn tiền cho khách" value={p.refundPaid}/><Fact label="Đã thanh toán phí GHN" value={p.carrierCashPaid}/></View>
    </View><Text style={s.small}>Doanh thu và chi phí ghi nhận khác thời điểm thu chi thực tế. Các số trên chưa phải lợi nhuận ròng của sàn.</Text></Panel>
    <Panel title="Lịch sử thu chi gần đây" action={<Action title="Xem tất cả" onPress={onCash}/>}><FinanceRows page={{items:data.recent,page:1,pageSize:6,totalItems:data.recent.length}} compact section="CASH" onSelect={onSelect}/></Panel>
    <FinanceTrend data={data}/>
    {b.financialReviewCount>0&&<Text role="alert" style={[s.body,{color:'#986414',backgroundColor:'#FFF7E8',padding:12,borderRadius:7}]}>{b.financialReviewCount} đơn cần rà soát dữ liệu tài chính gốc. Cần đối chiếu chứng từ; hệ thống không tự áp phí hiện tại cho đơn cũ.</Text>}
  </View>;
}
function Fact({label,value,color}:{label:string;value:number;color?:string}){return <View style={[s.between,{alignItems:'flex-start'}]}><Text style={[s.body,{flex:1,minWidth:120}]}>{label}</Text><Text style={[s.body,{fontWeight:'600',color:color??'#252733'}]}>{money(value)}</Text></View>;}
