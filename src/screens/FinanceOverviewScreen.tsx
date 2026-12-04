import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ArrowDown, ArrowUp, BellRing, CalendarDays, CheckCircle2, ChevronRight, Coins, CreditCard, Equal, Store, Tag, TriangleAlert, Truck, Users, Wallet } from 'lucide-react-native';
import { DateRangePicker } from '../components/dashboard/DateRangePicker';
import { StoreDialog } from '../components/stores/StoreControls';
import { FinanceCard, MiniMetric, PaymentMetric, ValueRow, green, red, v } from '../components/finance-overview/FinanceOverviewUI';
import { FinanceCashChart } from '../components/finance-overview/FinanceCashChart';
import { ReferralRewardFinancePanel } from '../components/finance-overview/ReferralRewardFinancePanel';
import { FinanceRecordDialog, type FinanceSelection } from '../components/finance-overview/FinanceRecordDialog';
import { dateRange, formatDate, money, validateRange, type DateRange, type Preset } from '../features/dashboard';
import { availableFinanceRange, financeDateRange, financeOverviewQuery, previousFinancePeriod, readFinanceOverviewData, uniqueFinanceIssues } from '../features/finance-overview';
import { useFinanceOverview } from '../features/useFinanceOverview';
import { colors } from '../theme';

export default function FinanceOverviewScreen(){
  const params=useLocalSearchParams<{from?:string;to?:string;preset?:string}>();
  const calendarLimit=[financeDateRange('year').to,financeDateRange('thisWeek').to].sort().at(-1)!;
  const initialRange=typeof params.from==='string'&&typeof params.to==='string'&&!validateRange(params.from,params.to,calendarLimit,366)?{from:params.from,to:params.to}:financeDateRange('thisMonth');
  const [range,setRange]=useState<DateRange>(initialRange),[preset,setPreset]=useState<Preset>(()=>params.preset&&['today','yesterday','week','month','thisWeek','thisMonth','quarter','year','custom'].includes(params.preset)?params.preset as Preset:params.from?'custom':'thisMonth');
  const [revision,setRevision]=useState(0),[help,setHelp]=useState(''),[selection,setSelection]=useState<FinanceSelection|null>(null);
  const width=useWindowDimensions().width,wide=width>=1280,compactView=width<650,today=dateRange('today'),available=availableFinanceRange(range,today.to),previous=available?previousFinancePeriod(available):null;
  const data=useFinanceOverview(available?`/admin/marketplace-finance/insights?${financeOverviewQuery(available)}`:null,readFinanceOverviewData,revision);
  const comparison=useFinanceOverview(data.data&&previous?`/admin/marketplace-finance/insights?${financeOverviewQuery(previous)}`:null,readFinanceOverviewData,revision);
  const historical=range.to<today.to;
  const current=useFinanceOverview(data.data&&historical?`/admin/marketplace-finance/insights?${financeOverviewQuery(today)}`:null,readFinanceOverviewData,revision);
  const attention=historical?current:data,insights=data.data,o=insights?.overview,p=o?.period,b=o?.balances,performance=insights?.performance;
  const issues=uniqueFinanceIssues(attention.data?.alerts??[]),refresh=()=>setRevision(n=>n+1);
  const open=(title:string,section:string,status='ALL',current=false)=>{
    const keys=section==='PAYMENT_EVENTS'?['customerPaid','refundPaid']:section==='ONLINE_PAYMENTS'?['onlinePaid','onlineRefundPaid']:section==='COD_PAYMENTS'?['codCollected','codRefundPaid']:null;
    const gross=keys?p?.[keys[0]]:undefined,refunded=keys?p?.[keys[1]]:undefined;
    setSelection({title,section,status,current,paymentSummary:typeof gross==='number'&&typeof refunded==='number'?{gross,refunded,net:gross-refunded}:undefined});
  };
  const detailsRange=selection?.current?today:available??today;
  return <ScrollView style={styles.page} contentContainerStyle={[styles.container,compactView&&{padding:12}]} showsVerticalScrollIndicator={false}>
    <View style={styles.content}>
      <View style={styles.heading}><View style={{gap:4}}><Text role="heading" aria-level={1} style={styles.title}>Tổng quan tài chính</Text><Text style={styles.subtitle}>Theo dõi tình hình tài chính toàn sàn</Text></View>
        <DateRangePicker range={range} preset={preset} maxDate={calendarLimit} maxDays={366} presets={['today','yesterday','week','thisWeek','month','thisMonth','quarter','year','custom']} onChange={(next,key)=>{const selected=key==='custom'?next:financeDateRange(key);setRange(selected);setPreset(key);setSelection(null);router.setParams({from:selected.from,to:selected.to,preset:key});}}/>
      </View>
      {range.to>today.to&&available&&<Text style={v.muted}>Số liệu thực tế đến {formatDate(available.to)}; các ngày chưa đến chưa có phát sinh.</Text>}
      {!available?<View style={styles.loading}><CalendarDays size={28} color="#A1A6B4"/><Text style={v.label}>Kỳ báo cáo chưa bắt đầu</Text></View>:data.loading?<View accessibilityLabel="Đang tải tổng quan tài chính" style={styles.loading}><ActivityIndicator color={red}/><Text style={v.muted}>Đang tải dữ liệu tài chính…</Text></View>:data.error?<View role="alert" style={styles.loading}><Text style={{color:red}}>{data.error}</Text><Pressable accessibilityRole="button" onPress={refresh}><Text style={{color:red,fontWeight:'600'}}>Thử lại</Text></Pressable></View>:insights&&o&&p&&b&&performance?<>
        <FinanceCard title="Thanh toán đơn hàng" help="Tổng tiền khách thực trả sau voucher, gồm tiền hàng và phí ship khách chịu. Online tính theo ngày thanh toán thành công; COD tính theo ngày GHN xác thực thu hộ và số tiền thực thu. Chỉ đổi trạng thái giao hàng nội bộ chưa đủ để ghi nhận thanh toán COD. Hạn bảo vệ 7 ngày, quyết toán shop và ngày tiền về ngân hàng không đổi kỳ thanh toán. Đây chưa phải tiền thực về ngân hàng sàn. Tỷ lệ so sánh phần kỳ đã trôi qua với khoảng liền trước cùng số ngày." onHelp={setHelp}>
          <View style={styles.paymentGrid}>
            <PaymentMetric label="Tổng tiền khách thanh toán" value={p.customerPaid} previous={comparison.data?.overview.period.customerPaid} Icon={Wallet} color={red} background="#FFF0F2" onPress={()=>open('Thanh toán của khách','PAYMENT_EVENTS')}/>
            <PaymentMetric label="Thanh toán online" value={p.onlinePaid} previous={comparison.data?.overview.period.onlinePaid} Icon={CreditCard} color="#347FF2" background="#EDF5FF" onPress={()=>open('Thanh toán online','ONLINE_PAYMENTS')}/>
            <PaymentMetric label="Thanh toán COD" value={p.codCollected} previous={comparison.data?.overview.period.codCollected} Icon={Truck} color="#F18424" background="#FFF5E9" onPress={()=>open('COD đã thu hộ','COD_PAYMENTS')}/>
          </View>
        </FinanceCard>
        <View style={styles.middle}>
          <View style={{flexGrow:2,flexBasis:wide?430:'100%',minWidth:0}}><FinanceCard title="Doanh thu và chi phí của sàn" help="Phí sàn và chi phí là các khoản được ghi nhận trong kỳ. Voucher sàn là chi phí riêng. Chưa có dữ liệu phí cổng và chi phí vận hành khác nên kết quả chưa phải lợi nhuận ròng." onHelp={setHelp} onPress={()=>open('Doanh thu và chi phí đã ghi nhận','ECONOMICS')} style={{flex:1}}>
            <View style={styles.revenueGrid}>
              <Pressable accessibilityRole="button" accessibilityLabel="Xem tổng phí sàn thu được" onPress={()=>open('Phí sàn thu được','REVENUE')} style={[styles.revenueMetric,{backgroundColor:'#F0FAF4'}]}><View style={[v.iconBox,{width:34,height:34,backgroundColor:'#E2F5E9'}]}><Coins size={20} color={green}/></View><View style={{flex:1,gap:4}}><Text style={v.label}>Tổng phí sàn thu được</Text><Text style={[styles.revenueValue,{color:green}]}>{money(performance.revenueNet)}</Text></View></Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Xem tổng chi phí sàn" onPress={()=>open('Chi phí sàn','COSTS')} style={[styles.revenueMetric,{backgroundColor:'#FFF0F3'}]}><View style={[v.iconBox,{width:34,height:34,backgroundColor:'#FFE2E8'}]}><Coins size={20} color={red}/></View><View style={{flex:1,gap:4}}><Text style={v.label}>Tổng chi phí sàn</Text><Text style={[styles.revenueValue,{color:red}]}>{money(performance.totalRecordedCost)}</Text></View></Pressable>
            </View>
            <View style={styles.expenses}><MiniMetric label="Voucher sàn tài trợ" value={performance.voucherCost} Icon={Tag} onPress={()=>open('Voucher sàn tài trợ','VOUCHER_COST')}/><MiniMetric label="Vận chuyển sàn chịu" value={performance.shippingCost} Icon={Truck} onPress={()=>open('Chi phí sàn','COSTS')}/><MiniMetric label="Hoa hồng Affiliate" value={performance.affiliateCost} Icon={Users} onPress={()=>open('Chi phí sàn','COSTS')}/></View>
          </FinanceCard></View>
          <View style={{flexGrow:1,flexBasis:wide?240:compactView?'100%':260,minWidth:0}}><FinanceCard title="Đối soát GHN" Icon={Truck} onHelp={setHelp} onPress={()=>open('Đối soát GHN','CARRIER_DEBTS')} style={{flex:1}}>
            <Text style={v.muted}>Theo kỳ báo cáo đã chọn</Text><View style={styles.period}><CalendarDays size={13} color="#7B8191"/><Text style={styles.periodText}>{formatDate(range.from)} – {formatDate(range.to)}</Text></View>
            <ValueRow label="Tiền thu hộ (COD)" value={p.codCollected} help="Tiền GHN đã xác thực thu hộ trong kỳ, gồm tiền hàng và phí ship khách trả sau voucher. Chưa đồng nghĩa GHN đã chuyển về tài khoản sàn." onHelp={setHelp} onPress={()=>open('Tiền thu hộ COD trong kỳ','COD_PAYMENTS')}/>
            <ValueRow label="Phí dịch vụ (ship)" value={p.shippingTotal} help="Phí GHN thực tế phát sinh và các điều chỉnh trong kỳ. Không cộng báo giá chưa xác nhận; chưa đồng nghĩa sàn đã thanh toán GHN." onHelp={setHelp} onPress={()=>open('Phí dịch vụ GHN trong kỳ','CHARGES')}/>
            <Text style={[v.label,{fontWeight:'700',marginTop:4}]}>Nợ tồn</Text>
            <ValueRow label="GHN còn phải chuyển COD cho sàn" value={b.codReceivable} onHelp={setHelp} onPress={()=>open('GHN còn phải chuyển COD cho sàn','COD_DEBTS')}/>
            <Text style={v.muted}>Số dư COD đầu kỳ: {money(b.openingCodReceivable??0)}</Text>
            <ValueRow label="Sàn còn phải trả phí dịch vụ GHN" value={b.carrierPayable} onHelp={setHelp} onPress={()=>open('Sàn còn phải trả phí dịch vụ GHN','CARRIER_FEES')}/>
            <Text style={v.muted}>Số dư phí dịch vụ đầu kỳ: {money(b.openingCarrierPayable??0)}</Text>
            {(b.carrierFeeRefundReceivable??0)>0&&<ValueRow label="Phí GHN cần hoàn lại" value={b.carrierFeeRefundReceivable} onHelp={setHelp} onPress={()=>open('Phí GHN cần hoàn lại','CARRIER_FEE_CREDITS')}/>}
            <Text style={v.muted}>Số còn lại tính đến thời điểm báo cáo, gồm tồn kỳ trước và phát sinh kỳ này. COD và phí dịch vụ theo dõi riêng, không cấn trừ.</Text>
          </FinanceCard></View>
          <View style={{flexGrow:1,flexBasis:wide?240:compactView?'100%':260,minWidth:0}}><FinanceCard title="Tài chính cửa hàng" Icon={Store} onHelp={setHelp} onPress={()=>open('Số dư cửa hàng','STORES')} style={{flex:1}}>
            <Text style={v.muted}>Tính đến {new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'}).format(new Date(o.asOf))}</Text>
            <ValueRow label="Tiền chờ quyết toán cho shop" value={b.shopPending} help="Gồm khoản chuyển tiếp chưa quyết toán đến thời điểm báo cáo. Khoản giữ do tranh chấp có thể nằm trong số này, không cộng trùng." onHelp={setHelp} onPress={()=>open('Đơn chờ quyết toán','SETTLEMENTS','UNSETTLED')}/>
            <ValueRow label="Tiền đang yêu cầu rút" value={b.withdrawalReserved} help="Khoản đã được giữ cho yêu cầu rút, chưa phải tiền thực chi ngân hàng. Số dư này gồm yêu cầu từ các kỳ trước." onHelp={setHelp} onPress={()=>open('Yêu cầu rút tiền đang xử lý','WITHDRAWALS','ACTIVE')}/>
          </FinanceCard></View>
        </View>
        <View style={styles.bottom}>
          <View style={{flexGrow:1.35,flexBasis:wide?560:'100%',minWidth:0}}><FinanceCard title="Dòng tiền thực tế" help="Chỉ gồm tiền đã thực vào hoặc ra tài khoản sàn theo ngày ghi nhận trong kỳ. Không gồm cộng ví, giữ tiền rút hay ghi nhận doanh thu nội bộ. Chênh lệch không phải lợi nhuận hoặc số dư ngân hàng." onHelp={setHelp} onPress={()=>open('Dòng tiền thực tế','CASH')} style={{flex:1}}>
            <View style={styles.cashTotals}><MiniMetric label="Tổng tiền vào" value={p.cashIncoming} Icon={ArrowDown} color={green} onPress={()=>open('Dòng tiền thực tế','CASH')}/><MiniMetric label="Tổng tiền ra" value={p.cashOutgoing} Icon={ArrowUp} color={red} onPress={()=>open('Dòng tiền thực tế','CASH')}/><MiniMetric label="Chênh lệch" value={p.cashNet} Icon={Equal}/></View>
            <FinanceCashChart days={o.daily} range={range}/>
          </FinanceCard></View>
          <View style={{flexGrow:1,flexBasis:wide?380:'100%',minWidth:0}}><FinanceCard title="Cần xử lý" help="Các vấn đề thực tế đang cần xử lý, không phụ thuộc kỳ báo cáo lịch sử. Không tự giả định COD quá hạn hoặc thiếu nguồn tiền khi chưa có dữ liệu xác định." onHelp={setHelp} style={{flex:1}}>
            <View style={v.between}><Text style={v.muted}>Tình trạng hiện tại</Text>{issues.length>0&&<Text style={styles.issueCount}>{issues.length} vấn đề</Text>}</View>
            {attention.loading?<ActivityIndicator color={red}/>:attention.error?<View style={{gap:9}}><Text role="alert" style={{color:red}}>{attention.error}</Text><Pressable accessibilityRole="button" onPress={refresh}><Text style={{color:red}}>Thử lại</Text></Pressable></View>:issues.length?issues.map(issue=>{
              const Icon=issue.severity==='error'?TriangleAlert:BellRing;
              return <Pressable key={`${issue.section}/${issue.status}`} accessibilityRole="button" accessibilityLabel={`Xử lý ${issue.label}`} onPress={()=>open(issue.label,issue.section,issue.status,true)} style={({pressed})=>[styles.issue,{opacity:pressed?.7:1}]}><View style={[v.iconBox,{width:34,height:34,backgroundColor:issue.severity==='error'?'#FFF0F2':'#FFF6E9'}]}><Icon size={18} color={issue.severity==='error'?red:'#E68D24'}/></View><View style={{flex:1,gap:4}}><Text style={[v.label,{fontWeight:'600'}]}>{issue.label}</Text><Text style={v.muted}>{issue.section==='CARRIER_FEES'?'Kiểm tra khoản phí còn phải trả':issue.section==='SETTLEMENTS'?'Kiểm tra dữ liệu gốc của đơn':'Xem danh sách cần xử lý'}</Text></View><Text style={[v.amount,{fontSize:13}]}>{issue.amount!==0?money(issue.amount):`${issue.count} đơn`}</Text><ChevronRight size={13} color="#A1A6B4"/></Pressable>;
            }):<View style={styles.clear}><CheckCircle2 size={28} color={green}/><Text style={v.label}>Không có vấn đề cần xử lý</Text></View>}
            {b.shopDisputed>0&&<Pressable accessibilityRole="button" onPress={()=>setHelp('Khoản giữ do tranh chấp đã nằm trong các nhóm số dư liên quan, không cộng thêm thành nghĩa vụ mới.')}><Text style={v.muted}>Tiền đang giữ do tranh chấp: {money(b.shopDisputed)}</Text></Pressable>}
          </FinanceCard></View>
        </View>
        {available&&<ReferralRewardFinancePanel key={`${available.from}/${available.to}`} range={available} revision={revision} onHelp={setHelp}/>}
      </>:null}
    </View>
    {!!help&&<StoreDialog visible title="Thông tin chỉ số" onClose={()=>setHelp('')}><Text style={{fontSize:14,lineHeight:23,color:colors.text}}>{help}</Text></StoreDialog>}
    {selection&&<FinanceRecordDialog key={`${selection.section}/${selection.status}/${selection.current}`} selection={selection} range={detailsRange} onClose={()=>setSelection(null)} onUpdated={()=>setRevision(n=>n+1)}/>}
  </ScrollView>;
}
const styles=StyleSheet.create({page:{flex:1,backgroundColor:'#F5F6FB'},container:{padding:20,paddingBottom:24},content:{width:'100%',maxWidth:1500,alignSelf:'center',gap:12},heading:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',alignItems:'center',gap:12,marginBottom:2},title:{fontSize:22,lineHeight:30,fontWeight:'700',letterSpacing:-.6,color:'#161922'},subtitle:{fontSize:12,lineHeight:18,color:'#666D7C'},paymentGrid:{flexDirection:'row',flexWrap:'wrap',gap:12},middle:{flexDirection:'row',flexWrap:'wrap',alignItems:'stretch',gap:12},bottom:{flexDirection:'row',flexWrap:'wrap',alignItems:'stretch',gap:12},revenueGrid:{flexDirection:'row',flexWrap:'wrap',gap:10},revenueMetric:{flexGrow:1,flexBasis:180,minWidth:0,padding:10,borderRadius:10,flexDirection:'row',alignItems:'center',gap:12},revenueValue:{fontSize:21,lineHeight:28,fontWeight:'700',fontVariant:['tabular-nums']},expenses:{flexDirection:'row',flexWrap:'wrap',gap:12,paddingTop:0},period:{flexDirection:'row',alignItems:'center',gap:6,padding:7,borderRadius:7,backgroundColor:'#F6F7FB'},periodText:{fontSize:10,lineHeight:17,color:'#5E6575',flexShrink:1},cashTotals:{flexDirection:'row',flexWrap:'wrap',gap:12},loading:{minHeight:300,justifyContent:'center',alignItems:'center',gap:18},issue:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:9,borderBottomWidth:1,borderBottomColor:'#F0F1F5'},issueCount:{fontSize:10,lineHeight:18,fontWeight:'600',color:red,paddingHorizontal:8,paddingVertical:1,borderRadius:10,backgroundColor:'#FFF0F2'},clear:{minHeight:140,justifyContent:'center',alignItems:'center',gap:10}});
