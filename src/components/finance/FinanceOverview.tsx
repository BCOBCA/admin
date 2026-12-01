import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, CheckCircle2 } from 'lucide-react-native';
import { formatDate, money } from '../../features/dashboard';
import type { FinanceOverview as Overview, FinanceRecord, FinanceInsights } from '../../features/finance';
import { colors } from '../../theme';
import { Action, FinanceRows, Panel, time } from './FinanceUI';
import { FinanceTrend } from './FinanceCharts';
import { FinancePerformance, FinanceAnalytics, FinanceAttention, FinanceCoverage } from './FinanceAnalytics';

type Props={data:Overview;insights?:FinanceInsights;onNavigate:(section:string,status:string)=>void;onPayments:()=>void;onCash:()=>void;onShops:()=>void;onCarrier:(section:'COD_SHIPMENTS'|'CHARGES'|'CLAIMS')=>void;onSettlement:()=>void;onWithdrawals:()=>void;onRefunds:()=>void;onSelect:(row:FinanceRecord)=>void};

export function FinanceOverview({data,insights,onNavigate,onPayments,onCash,onShops,onCarrier,onSettlement,onWithdrawals,onRefunds,onSelect}:Props){
  const {width}=useWindowDimensions(),p=data.period,b=data.balances,wide=width>=1100;
  const column={flexGrow:1,flexBasis:wide?440:'100%' as const,minWidth:0};
  const followups=[
    {label:'COD chờ GHN chuyển về',amount:b.codReceivable,onPress:()=>onCarrier('COD_SHIPMENTS')},
    {label:'Phí GHN chưa thanh toán',amount:b.carrierPayable,onPress:()=>onCarrier('CHARGES')},
    {label:'Khách đang chờ hoàn tiền',amount:b.refundPending,onPress:onRefunds},
    {label:'Shop đang yêu cầu rút',amount:b.withdrawalReserved,onPress:onWithdrawals},
    {label:'Shop còn nợ sàn',amount:b.shopDebt,onPress:onShops},
    {label:'Bồi thường đang chờ nhận',amount:b.compensationPending,onPress:()=>onCarrier('CLAIMS')},
  ].filter(item=>item.amount>0);
  return <View style={styles.overview}>
    <View style={styles.sectionHeading}><View style={styles.headingCopy}>
      <Text role="heading" aria-level={2} style={styles.sectionTitle}>Phát sinh trong kỳ</Text>
      <Text style={styles.caption}>{formatDate(data.from)} – {formatDate(data.to)}</Text>
    </View><Text style={styles.caption}>Số tiền theo kỳ đang chọn</Text></View>
    <View style={styles.metrics}>
      <Metric label="Khách đã thanh toán" value={p.customerPaid} note="Online và COD được ghi nhận" onPress={onPayments}/>
      <Metric label="Thanh toán online" value={p.onlinePaid} note="Khách đã thanh toán thành công" onPress={()=>onNavigate('ONLINE_PAYMENTS','ALL')}/>
      <Metric label="COD đã thu hộ" value={p.codCollected} note="GHN đã thu từ khách, chưa phải tiền về sàn" onPress={()=>onNavigate('COD_PAYMENTS','ALL')}/>
      <Metric label="Sàn đã thực nhận" value={p.cashIncoming} note="Các khoản đã về tài khoản sàn" onPress={onCash} color={styles.incoming.color} direction="in"/>
    </View>
    <View style={styles.sectionHeading}><View style={styles.headingCopy}>
      <Text role="heading" aria-level={2} style={styles.sectionTitle}>Số dư và khoản cần theo dõi</Text>
      <Text style={styles.caption}>Tính đến {time(data.asOf)} · Gồm số dư chuyển tiếp từ kỳ trước</Text>
    </View></View>
    <View style={styles.columns}>
      <View style={column}><Panel title="Số dư cửa hàng" action={<Action title="Xem cửa hàng" onPress={onShops}/>}>
        <View style={styles.available}><Text style={styles.body}>Shop có thể yêu cầu rút</Text><Text style={styles.balance}>{money(b.shopAvailable)}</Text></View>
        <Fact label="Đang yêu cầu rút" value={b.withdrawalReserved}/><Fact label="Chờ quyết toán" value={b.shopPending}/><Fact label="Đang giữ do tranh chấp" value={b.shopDisputed}/>
        <Text style={styles.caption}>Đây là số dư sổ shop, không phải số dư ngân hàng của sàn. Tiền tranh chấp có thể nằm trong khoản chờ quyết toán hoặc khoản tạm giữ; không cộng các mục thành tổng.</Text>
        <TextLink title="Kiểm tra đơn chờ quyết toán" onPress={onSettlement}/>
      </Panel></View>
      <View style={[column,{gap:20}]}>{insights&&<FinanceAttention alerts={insights.alerts} onNavigate={onNavigate}/>}<Panel title="Cần theo dõi">
        {b.financialReviewCount>0&&<Pressable accessibilityRole="button" onPress={onSettlement} style={({pressed})=>[styles.warning,pressed&&styles.pressed]}>
          <Text style={styles.warningTitle}>{b.financialReviewCount} đơn cần rà soát tài chính</Text><Text style={styles.warningCopy}>Kiểm tra dữ liệu gốc và phân bổ trước khi quyết toán.</Text><Text style={styles.warningTitle}>Xem đơn hàng →</Text>
        </Pressable>}
        {p.codPaidUnverified>0&&<View role="alert" style={styles.warning}>
          <Text style={styles.warningTitle}>{p.codPaidUnverifiedCount} đơn COD thiếu xác nhận thu hộ</Text><Fact label="Giá trị trong kỳ" value={p.codPaidUnverified}/><Text style={styles.warningCopy}>Chưa tính là tiền sàn thực nhận.</Text><TextLink title="Kiểm tra thanh toán" onPress={onPayments}/>
        </View>}
        {followups.map(item=><Pressable key={item.label} accessibilityRole="button" accessibilityLabel={`${item.label}: ${money(item.amount)}`} onPress={item.onPress} style={({pressed})=>[styles.followup,pressed&&styles.pressed]}>
          <Text style={[styles.body,styles.flex]}>{item.label}</Text><Text style={styles.factValue}>{money(item.amount)}</Text><ArrowRight size={15} color={colors.muted}/>
        </Pressable>)}
        {!followups.length&&b.financialReviewCount===0&&p.codPaidUnverified===0&&<View style={styles.clearState}>
          <CheckCircle2 size={22} color={styles.incoming.color}/><View style={styles.flex}><Text style={styles.factValue}>Không có khoản tồn đọng cần theo dõi</Text><Text style={styles.caption}>Tại thời điểm chốt số dư đã chọn.</Text></View>
        </View>}
        <Text style={styles.caption}>Các khoản trên được theo dõi riêng; COD nhận đủ, phí GHN thanh toán riêng.</Text>
      </Panel></View>
    </View>
    <View style={styles.sectionHeading}><Text role="heading" aria-level={2} style={styles.sectionTitle}>Chi tiết trong kỳ</Text></View>
    <View style={styles.columns}>
      <View style={column}><Panel title="Thanh toán của khách" action={<Action title="Xem thanh toán" onPress={onPayments}/>}>
        <Fact label="Thanh toán online" value={p.onlinePaid}/><Fact label="COD có xác nhận thu hộ" value={p.codPaidConfirmed}/>
        <View style={styles.explanation}><Text style={styles.caption}>Thanh toán online được xác nhận qua cổng thanh toán. Trạng thái đã thanh toán không cho biết tiền đã được cổng chuyển về ngân hàng sàn.</Text></View>
        <Fact label="Đã quyết toán vào số dư shop" value={p.shopSettled}/><Text style={styles.caption}>Quyết toán là ghi nhận nội bộ, chưa phải chuyển tiền cho shop.</Text>
      </Panel></View>
      <View style={column}><Panel title="Tiền qua tài khoản sàn" action={<Action title="Xem thu chi" onPress={onCash}/>}>
        <Fact label="Tổng tiền thực chi" value={p.cashOutgoing}/><Fact label="Thu trừ chi trong kỳ" value={p.cashNet}/>
        <View style={styles.cashBreakdown}>
          <View style={styles.cashGroup}><Text style={styles.groupTitle}>Tiền vào</Text><Fact label="Nhận COD" value={p.codCashReceived}/><Fact label="Nhận bồi thường" value={p.compensationReceived}/>{p.onlineCashReceived!==0&&<Fact label="Online theo biên nhận cũ" value={p.onlineCashReceived}/>}</View>
          <View style={styles.cashGroup}><Text style={styles.groupTitle}>Tiền ra</Text><Fact label="Chuyển cho shop" value={p.shopPaid}/><Fact label="Hoàn cho khách" value={p.refundPaid}/><Fact label="Trả phí GHN" value={p.carrierCashPaid}/><Fact label="Chi hoa hồng affiliate" value={p.affiliateCashPaid}/></View>
        </View>
        <Text style={styles.caption}>Chỉ gồm tiền vào, ra đã ghi nhận; bao gồm biên nhận online trước đây. Xác nhận thanh toán qua cổng không tự ghi nhận tiền về ngân hàng. Thu trừ chi không phải lợi nhuận hoặc số dư tài khoản.</Text>
      </Panel></View>
    </View>
    {insights?<FinancePerformance data={insights}/>:    <Panel title="Phí và chi phí của sàn trong kỳ"><View style={styles.costs}>
      <View style={styles.feeRevenue}><Text style={styles.body}>Doanh thu phí sàn</Text><Text style={styles.feeAmount}>{money(p.platformFee)}</Text><Text style={styles.caption}>Sau các điều chỉnh hoàn tiền</Text></View>
      <View style={styles.costDetails}><Fact label="Trợ giá voucher cho shop" value={p.platformVoucherSubsidy}/><Fact label="Vận chuyển sàn chịu" value={p.platformShippingCost}/>
        {!!p.roundingGain&&<Fact label="Chênh lệch làm tròn tăng thu" value={p.roundingGain}/>}{!!p.roundingCost&&<Fact label="Chênh lệch làm tròn tăng chi" value={p.roundingCost}/>}
        <Text style={styles.caption}>Ghi nhận theo kỳ quyết toán hoặc ngày phát sinh phí; các khoản này không cùng thời điểm với dòng tiền và chưa phải lợi nhuận ròng.</Text>
      </View>
    </View></Panel>}
    {insights&&<FinanceAnalytics data={insights}/>}
    <View style={styles.columns}>
      {!insights&&<View style={column}><FinanceTrend data={data}/></View>}
      <View style={column}><Panel title="Thu chi gần đây trong kỳ" action={<Action title="Xem tất cả" onPress={onCash}/>}>
        {data.recent.length?<FinanceRows page={{items:data.recent,page:1,pageSize:6,totalItems:data.recent.length}} compact section="CASH" onSelect={onSelect}/>:<Text style={styles.caption}>Chưa có giao dịch thu chi trong kỳ đã chọn. Số dư shop có thể được chuyển tiếp từ kỳ trước.</Text>}
      </Panel></View>
    </View>
    {insights&&<FinanceCoverage data={insights}/>}
  </View>;
}

function Metric({label,value,note,onPress,color=colors.text,direction}:{label:string;value:number;note:string;onPress:()=>void;color?:string;direction?:'in'|'out'}){
  const compact=useWindowDimensions().width<600;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${money(value)}. Xem chi tiết`} onPress={onPress} style={({pressed})=>[styles.metric,compact&&styles.compactMetric,pressed&&styles.pressed]}>
    <View style={styles.metricHeading}><Text style={styles.metricLabel}>{label}</Text>{direction==='in'?<ArrowDownLeft size={17} color={color}/>:direction==='out'?<ArrowUpRight size={17} color={color}/>:<ArrowRight size={16} color={colors.muted}/>}</View>
    <Text style={[styles.metricValue,compact&&styles.compactMetricValue,{color}]}>{money(value)}</Text><Text style={styles.caption}>{note}</Text>
  </Pressable>;
}
function Fact({label,value}:{label:string;value:number}){return <View style={styles.fact}><Text style={[styles.body,styles.flex]}>{label}</Text><Text style={styles.factValue}>{money(value)}</Text></View>;}
function TextLink({title,onPress}:{title:string;onPress:()=>void}){return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>[styles.textLink,pressed&&styles.pressed]}><Text style={styles.linkText}>{title}</Text><ArrowRight size={15} color={colors.primary}/></Pressable>;}

const styles=StyleSheet.create({
  overview:{gap:20,minWidth:0,maxWidth:1440,width:'100%',alignSelf:'center'},sectionHeading:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:8,paddingTop:4},
  headingCopy:{gap:5,minWidth:0,flexShrink:1},sectionTitle:{fontSize:17,lineHeight:25,fontWeight:'700',color:colors.text},caption:{fontSize:12,lineHeight:19,color:colors.muted},body:{fontSize:14,lineHeight:22,color:colors.text},flex:{flex:1,minWidth:0},
  metrics:{flexDirection:'row',flexWrap:'wrap',gap:1,backgroundColor:colors.border,borderWidth:1,borderColor:colors.border,borderRadius:10,overflow:'hidden'},
  metric:{flexGrow:1,flexBasis:230,minWidth:0,padding:20,gap:8,backgroundColor:colors.surface},metricHeading:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},metricLabel:{fontSize:13,lineHeight:20,fontWeight:'600',color:colors.muted,flex:1},metricValue:{fontSize:29,lineHeight:39,fontWeight:'700',fontVariant:['tabular-nums'],letterSpacing:-.5},
  compactMetric:{flexBasis:140,padding:16},compactMetricValue:{fontSize:23,lineHeight:32},
  incoming:{color:'#22834B'},outgoing:{color:'#C72B37'},pressed:{opacity:.7},columns:{flexDirection:'row',flexWrap:'wrap',gap:20,alignItems:'flex-start'},
  available:{gap:5,paddingVertical:6},balance:{fontSize:32,lineHeight:43,fontWeight:'700',color:colors.text,fontVariant:['tabular-nums'],letterSpacing:-.5},
  fact:{flexDirection:'row',alignItems:'baseline',flexWrap:'wrap',gap:12},factValue:{fontSize:14,lineHeight:22,fontWeight:'600',color:colors.text,fontVariant:['tabular-nums']},followup:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:10,borderBottomWidth:1,borderBottomColor:colors.border},
  warning:{gap:8,backgroundColor:'#FFF7E8',borderRadius:7,padding:14},warningTitle:{fontSize:13,lineHeight:20,fontWeight:'600',color:'#865A12'},warningCopy:{fontSize:12,lineHeight:19,color:'#865A12'},clearState:{flexDirection:'row',alignItems:'flex-start',gap:12,paddingVertical:12},explanation:{borderLeftWidth:2,borderLeftColor:colors.border,paddingLeft:12},
  cashBreakdown:{flexDirection:'row',flexWrap:'wrap',gap:24},cashGroup:{flexGrow:1,flexBasis:220,minWidth:0,gap:12},groupTitle:{fontSize:12,lineHeight:19,fontWeight:'600',color:colors.muted},
  costs:{flexDirection:'row',flexWrap:'wrap',gap:24},feeRevenue:{flexGrow:1,flexBasis:220,gap:6},feeAmount:{fontSize:25,lineHeight:34,fontWeight:'700',color:'#22834B',fontVariant:['tabular-nums']},costDetails:{flexGrow:2,flexShrink:1,flexBasis:300,minWidth:0,gap:12},
  textLink:{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',gap:8,minHeight:38,paddingVertical:7},linkText:{fontSize:13,lineHeight:20,fontWeight:'600',color:colors.primary},
});
