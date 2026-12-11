import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ArrowDown, ArrowUp, BellRing, CalendarDays, CheckCircle2, ChevronRight, Coins, CreditCard, Download, Equal, Store, Tag, TriangleAlert, Truck, Users, Wallet } from 'lucide-react-native';
import { DateRangePicker } from '../components/dashboard/DateRangePicker';
import { StoreDialog } from '../components/stores/StoreControls';
import { FinanceCard, FinanceLoadingSkeleton, MiniMetric, PaymentMetric, ValueRow, green, red, v } from '../components/finance-overview/FinanceOverviewUI';
import { FinanceCashChart } from '../components/finance-overview/FinanceCashChart';
import { FinanceResultChart } from '../components/finance-overview/FinanceResultChart';
import { buildFinanceDetailRoute } from '../features/finance-detail';
import { dateRange, formatDate, money, validateRange, type DateRange, type Preset } from '../features/dashboard';
import { availableFinanceRange, financeDateRange, financeOverviewQuery, previousFinancePeriod, readFinanceOverviewData, uniqueFinanceIssues, FINANCE_EXCEL_ENABLED } from '../features/finance-overview';
import { useFinanceOverview } from '../features/useFinanceOverview';
import { colors } from '../theme';
import { exportFinanceWorkbook } from '../services/finance-export';

export default function FinanceOverviewScreen(){
  const params=useLocalSearchParams<{from?:string;to?:string;preset?:string}>();
  const calendarLimit=[financeDateRange('year').to,financeDateRange('thisWeek').to].sort().at(-1)!;
  const initialRange=typeof params.from==='string'&&typeof params.to==='string'&&!validateRange(params.from,params.to,calendarLimit,366)?{from:params.from,to:params.to}:financeDateRange('thisMonth');
  const presets:Preset[]=['today','yesterday','week','month','thisMonth','lastMonth','quarter','lastQuarter','year','lastYear','custom'];
  const [range,setRange]=useState<DateRange>(initialRange),[preset,setPreset]=useState<Preset>(()=>params.preset&&presets.includes(params.preset as Preset)?params.preset as Preset:params.from?'custom':'thisMonth');
  const [revision,setRevision]=useState(0),[help,setHelp]=useState('');
  const [exporting,setExporting]=useState(false),[exportError,setExportError]=useState('');
  const width=useWindowDimensions().width,wide=width>=1280,compactView=width<650,today=dateRange('today'),available=availableFinanceRange(range,today.to),previous=available?previousFinancePeriod(available):null;
  const data=useFinanceOverview(available?`/admin/marketplace-finance/insights?${financeOverviewQuery(available)}`:null,readFinanceOverviewData,revision);
  const comparison=useFinanceOverview(data.data&&previous?`/admin/marketplace-finance/insights?${financeOverviewQuery(previous)}`:null,readFinanceOverviewData,revision);
  const historical=range.to<today.to;
  const current=useFinanceOverview(data.data&&historical?`/admin/marketplace-finance/insights?${financeOverviewQuery(today)}`:null,readFinanceOverviewData,revision);
  const attention=historical?current:data,insights=data.data,o=insights?.overview,p=o?.period,b=o?.balances,performance=insights?.performance;
  const issues=uniqueFinanceIssues(attention.data?.alerts??[]),refresh=()=>setRevision(n=>n+1);
  const openCarrier=()=>router.push({pathname:'/ghn-reconciliation',params:available??today});
  const open=(title:string,section:string,status='ALL',current=false)=>{
    if(['CARRIER_DEBTS','COD_DEBTS','CARRIER_FEES','CARRIER_FEE_CREDITS'].includes(section)){router.push({pathname:'/ghn-reconciliation',params:current?today:available??today});return;}
    router.push(buildFinanceDetailRoute({title,section,status,current,range:current?today:available??today,overviewRange:range,preset,asOf:(current?attention.data?.overview:o)?.asOf,transactionType:section==='INTERNAL'?'SETTLEMENT_CREDIT':undefined}));
  };
  const exportReport=async()=>{
    if(!available||!o||exporting)return;setExporting(true);setExportError('');
    try{await exportFinanceWorkbook('SUMMARY',financeOverviewQuery(available,1,'','ALL',true,{asOf:o.asOf}));}
    catch(error){setExportError(error instanceof Error?error.message:'Không xuất được báo cáo.');}
    finally{setExporting(false);}
  };
  return <ScrollView style={styles.page} contentContainerStyle={[styles.container,compactView&&{padding:12}]} showsVerticalScrollIndicator={false}>
    <View style={styles.content}>
      <View style={styles.heading}><View style={{gap:4}}><Text role="heading" aria-level={1} style={styles.title}>Tổng quan tài chính</Text><Text style={styles.subtitle}>Theo dõi tình hình tài chính toàn sàn</Text></View>
        <View style={[v.row,{flexWrap:'wrap',maxWidth:'100%',width:compactView?'100%':undefined,flexShrink:1}]}><DateRangePicker range={range} preset={preset} maxDate={calendarLimit} maxDays={366} presets={presets} labels={{week:'7 ngày gần nhất',month:'30 ngày gần nhất',year:'Năm nay',custom:'Tùy chỉnh khoảng thời gian'}} onChange={(next,key)=>{const selected=key==='custom'?next:financeDateRange(key);setRange(selected);setPreset(key);router.setParams({from:selected.from,to:selected.to,preset:key});}}/>
          {FINANCE_EXCEL_ENABLED&&<Pressable accessibilityRole="button" accessibilityLabel="Xuất báo cáo Excel" disabled={!o||exporting} onPress={exportReport} style={[v.row,{padding:10,borderRadius:8,borderWidth:1,borderColor:'#E6E8F0',backgroundColor:'#FFF',opacity:!o||exporting?.5:1}]}><Download size={15} color={red}/><Text style={v.label}>{exporting?'Đang xuất…':'Xuất Excel'}</Text></Pressable>}
        </View>
      </View>
      {o&&<Text style={v.muted}>Cập nhật đến {new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'medium'}).format(new Date(o.asOf))} · UTC+7</Text>}
      {FINANCE_EXCEL_ENABLED&&!!exportError&&<Text role="alert" style={{color:red,fontSize:12}}>{exportError}</Text>}
      {range.to>today.to&&available&&<Text style={v.muted}>Số liệu thực tế đến {formatDate(available.to)}; các ngày chưa đến chưa có phát sinh.</Text>}
      {!available?<View style={styles.loading}><CalendarDays size={28} color="#A1A6B4"/><Text style={v.label}>Kỳ báo cáo chưa bắt đầu</Text></View>:data.loading?<FinanceLoadingSkeleton/>:data.error?<View role="alert" style={styles.loading}><Text style={{color:red}}>{data.error}</Text><Pressable accessibilityRole="button" onPress={refresh}><Text style={{color:red,fontWeight:'600'}}>Thử lại</Text></Pressable></View>:insights&&o&&p&&b&&performance?<>
        <FinanceCard title="Thanh toán đơn hàng" help="Online ghi nhận theo ngày thanh toán thành công, gồm thanh toán bằng ví và không chờ giao hàng. COD chỉ tính khi có bằng chứng GHN đã thu. Tiền sau voucher gồm tiền hàng và phí ship khách trả. Hoàn tiền theo ngày hoàn thành, kể cả thuộc đơn kỳ trước. Đây chưa phải doanh thu hoặc tiền thực về ngân hàng sàn." onHelp={setHelp}>
          <View style={styles.paymentGrid}>
            <PaymentMetric label="Tổng tiền khách thanh toán" value={p.customerPaid} previous={comparison.data?.overview.period.customerPaid} Icon={Wallet} color={red} background="#FFF0F2" onPress={()=>open('Thanh toán của khách','PAYMENT_EVENTS')}/>
            <PaymentMetric label="Thanh toán online" value={p.onlinePaid} previous={comparison.data?.overview.period.onlinePaid} Icon={CreditCard} color="#347FF2" background="#EDF5FF" onPress={()=>open('Thanh toán online','ONLINE_PAYMENTS')}/>
            <PaymentMetric label="Thanh toán COD" value={p.codCollected} previous={comparison.data?.overview.period.codCollected} Icon={Truck} color="#F18424" background="#FFF5E9" onPress={()=>open('COD đã thu hộ','COD_PAYMENTS')}/>
          </View>
          <View style={[styles.cashTotals,{borderTopWidth:1,borderColor:'#F0F1F5',paddingTop:8}]}>
            <MiniMetric label="Đã hoàn khách" value={p.refundPaid} Icon={ArrowUp} color={red} onPress={()=>open('Hoàn tiền thành công','COMPLETED_REFUNDS')}/>
            <MiniMetric label="Sau khi trừ tiền đã hoàn" value={p.customerPaidNet} Icon={Equal} onPress={()=>open('Thanh toán và hoàn tiền','PAYMENT_EVENTS')}/>
          </View>
        </FinanceCard>
        <View style={styles.middle}>
          <View style={{flex:1,flexBasis:wide?0:'100%',minWidth:0}}><FinanceCard title="Doanh thu và chi phí của sàn" help="Phí sàn lấy từ giá trị đã ghi nhận của đơn thực sự được quyết toán, theo ngày quyết toán và điều chỉnh. Voucher sàn, phí vận chuyển và Affiliate sàn chịu là chi phí riêng theo ngày ghi nhận nghĩa vụ. Chênh lệch chưa phải lợi nhuận ròng." onHelp={setHelp} onPress={()=>open('Doanh thu và chi phí đã ghi nhận','ECONOMICS')} style={{flex:1}}>
            <View style={styles.revenueGrid}>
              <Pressable accessibilityRole="button" accessibilityLabel="Xem phí sàn đã quyết toán" onPress={()=>open('Phí sàn đã quyết toán','REVENUE')} style={[styles.revenueMetric,{backgroundColor:'#F0FAF4'}]}><View style={[v.iconBox,{width:34,height:34,backgroundColor:'#E2F5E9'}]}><Coins size={20} color={green}/></View><View style={{flex:1,gap:4}}><Text style={v.label}>Phí sàn đã quyết toán</Text><Text style={[styles.revenueValue,{color:green}]}>{money(performance.revenueNet)}</Text></View></Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Xem tổng chi phí sàn" onPress={()=>open('Chi phí sàn','COSTS')} style={[styles.revenueMetric,{backgroundColor:'#FFF0F3'}]}><View style={[v.iconBox,{width:34,height:34,backgroundColor:'#FFE2E8'}]}><Coins size={20} color={red}/></View><View style={{flex:1,gap:4}}><Text style={v.label}>Tổng chi phí sàn</Text><Text style={[styles.revenueValue,{color:red}]}>{money(performance.totalRecordedCost)}</Text></View></Pressable>
            </View>
            <View style={styles.expenses}><MiniMetric label="Voucher sàn tài trợ" value={performance.voucherCost} Icon={Tag} onPress={()=>open('Voucher sàn tài trợ','VOUCHER_COST')}/><MiniMetric label="Vận chuyển sàn chịu" value={performance.shippingCost} Icon={Truck} onPress={()=>open('Chi phí sàn','COSTS')}/><MiniMetric label="Hoa hồng Affiliate" value={performance.affiliateCost} Icon={Users} onPress={()=>open('Chi phí sàn','COSTS')}/></View>
            <ValueRow label="Phí cổng thanh toán" value={performance.paymentFees} onHelp={setHelp} help="Chưa có sổ phí cổng thanh toán đầy đủ; không giả định bằng 0."/>
            <ValueRow label="Chi phí khác" value={performance.otherCost} onHelp={setHelp} help="Chỉ tính khi có dữ liệu ghi nhận thực tế; hiện chưa có sổ riêng."/>
            {!!p.platformReturnShippingCost&&<ValueRow label="Trong đó phí hoàn hàng sàn chịu" value={p.platformReturnShippingCost} onHelp={setHelp} help="Đã bao gồm trong vận chuyển sàn chịu, không cộng thêm vào tổng chi phí."/>}
            <ValueRow label="Chênh lệch phí sàn và chi phí" value={performance.operatingResult} onHelp={setHelp} help="Phí sàn đã quyết toán sau điều chỉnh trừ chi phí đã ghi nhận. Không phải lợi nhuận ròng hoặc lợi nhuận sau thuế."/>
          </FinanceCard></View>
          <View style={{flex:1,flexBasis:wide?0:'100%',minWidth:0}}><FinanceCard title="Đối soát GHN" Icon={Truck} help="Gồm nợ đã chốt và phát sinh chưa chốt. Số dư cuối kỳ gồm khoản chuyển tiếp từ kỳ trước. Mở Đối soát GHN để xem chi tiết, chốt kỳ và ghi nhận thanh toán. COD và phí dịch vụ được theo dõi riêng." onHelp={setHelp} onPress={openCarrier} style={{flex:1}}>
            <View style={styles.period}><CalendarDays size={13} color="#7B8191"/><Text style={styles.periodText}>{formatDate(range.from)} – {formatDate(range.to)}</Text></View>
            <View style={{flexDirection:'row',flexWrap:'wrap',gap:16}}>
            <View style={{flex:1,flexBasis:180,minWidth:0,gap:8}}>
            <Text style={[v.label,{fontWeight:'600'}]}>Phát sinh trong kỳ</Text>
            <ValueRow label="COD đã thu hộ" value={p.codCollected} help="COD thực thu theo bằng chứng GHN, chưa phải tiền ngân hàng sàn." onHelp={setHelp} onPress={()=>open('Tiền thu hộ COD trong kỳ','COD_PAYMENTS')}/>
            <ValueRow label="COD đã chuyển về" value={p.codMatchedGross} help="Tổng COD đã đối chiếu nhận về; phần tiền mặt và cấn trừ được theo dõi riêng." onHelp={setHelp} onPress={()=>open('COD đã nhận','COD_TRANSFERS')}/>
            <ValueRow label="Phí dịch vụ (ship)" value={p.shippingTotal} help="Phí GHN thực tế phát sinh và các điều chỉnh trong kỳ. Không cộng báo giá chưa xác nhận; chưa đồng nghĩa sàn đã thanh toán GHN." onHelp={setHelp} onPress={()=>open('Phí dịch vụ GHN trong kỳ','CHARGES')}/>
            <ValueRow label="Phí đã trả GHN" value={p.carrierCashPaid} onHelp={setHelp} onPress={()=>open('Thanh toán phí GHN','FEE_PAYMENTS')}/>
            {(p.carrierFeesOffset??0)!==0&&<ValueRow label="Phí cấn trừ COD" value={p.carrierFeesOffset} onHelp={setHelp} help="Khoản cấn trừ có giao dịch đối soát; không cộng thêm vào dòng tiền thực chi."/>}
            </View>
            <View style={{flex:1,flexBasis:180,minWidth:0,gap:8}}>
            <Text style={[v.label,{fontWeight:'600'}]}>Công nợ cuối kỳ</Text>
            <ValueRow label="COD còn phải thu" value={b.codReceivable} onHelp={setHelp} onPress={()=>open('GHN còn phải chuyển COD cho sàn','COD_DEBTS')}/>
            <Text style={v.muted}>COD đầu kỳ: {money(b.openingCodReceivable??0)}</Text>
            <ValueRow label="Phí GHN còn phải trả" value={b.carrierPayable} onHelp={setHelp} onPress={()=>open('Sàn còn phải trả phí dịch vụ GHN','CARRIER_FEES')}/>
            <Text style={v.muted}>Phí đầu kỳ: {money(b.openingCarrierPayable??0)}</Text>
            {(b.carrierFeeRefundReceivable??0)>0&&<ValueRow label="Phí GHN cần hoàn lại" value={b.carrierFeeRefundReceivable} onHelp={setHelp} onPress={()=>open('Phí GHN cần hoàn lại','CARRIER_FEE_CREDITS')}/>}
            </View>
            </View>
            <Text style={v.muted}>COD và phí dịch vụ được theo dõi riêng.</Text>
          </FinanceCard></View>
        </View>
        <View style={styles.bottom}>
          <View style={{flex:1,flexBasis:compactView?'100%':0,minWidth:0}}><FinanceCard title="Tài chính cửa hàng" Icon={Store} onHelp={setHelp} onPress={()=>open('Tài chính cửa hàng','STORES')} style={{flex:1}}>
            <Text style={v.muted}>Tính đến {new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'}).format(new Date(o.asOf))}</Text>
            <ValueRow label="Đã quyết toán vào ví trong kỳ" value={p.shopSettled} onHelp={setHelp} help="Chỉ tính giao dịch thực sự cộng tiền quyết toán vào ví, không suy từ số ngày đã giao." onPress={()=>open('Quyết toán vào ví','INTERNAL')}/>
            <ValueRow label="Đã chuyển khoản trong kỳ" value={p.shopPaid} onHelp={setHelp} onPress={()=>open('Chuyển khoản cho cửa hàng','SHOP_PAYMENTS')}/>
            <ValueRow label="Tiền chờ quyết toán cho shop" value={b.shopPending} help="Gồm khoản chuyển tiếp chưa quyết toán đến thời điểm báo cáo. Khoản giữ do tranh chấp có thể nằm trong số này, không cộng trùng." onHelp={setHelp} onPress={()=>open('Đơn chờ quyết toán','SETTLEMENTS','UNSETTLED')}/>
            <ValueRow label="Tiền đang yêu cầu rút" value={b.withdrawalReserved} help="Khoản đã được giữ cho yêu cầu rút, chưa phải tiền thực chi ngân hàng. Số dư này gồm yêu cầu từ các kỳ trước." onHelp={setHelp} onPress={()=>open('Yêu cầu rút tiền đang xử lý','WITHDRAWALS','ACTIVE')}/>
          </FinanceCard></View>
          <View style={{flex:1,flexBasis:compactView?'100%':0,minWidth:0}}><FinanceCard title="Hoàn tiền và công nợ" onHelp={setHelp} style={{flex:1}}>
            <Text style={v.muted}>Số dư tại thời điểm báo cáo, gồm khoản chuyển tiếp.</Text>
            <ValueRow label="Tiền chờ hoàn khách" value={b.refundPending} onHelp={setHelp} help="Nghĩa vụ hoàn tiền đã được ghi nhận nhưng chưa hoàn tất; yêu cầu khiếu nại chưa xác định không tự tính thành tiền phải hoàn." onPress={()=>open('Hoàn tiền chờ xử lý','REFUNDS','ACTIVE')}/>
            <ValueRow label="Tiền giữ do tranh chấp" value={b.shopDisputed} onHelp={setHelp} help="Khoản thực tế bị chặn quyết toán hoặc tạm giữ. Có phần đã nằm trong tiền chờ quyết toán, không cộng trùng thành nghĩa vụ mới." onPress={()=>open('Khoản giữ do tranh chấp','SETTLEMENTS','UNSETTLED')}/>
            <ValueRow label="Công nợ cần thu hồi từ shop" value={b.shopDebt} onHelp={setHelp} onPress={()=>open('Công nợ cửa hàng','DEBTS')}/>
          </FinanceCard></View>
        </View>
        <View style={styles.bottom}>
          <View style={{flex:2,flexBasis:wide?0:'100%',minWidth:0}}><FinanceCard title="Dòng tiền thực tế" help="Chỉ gồm tiền đã thực vào hoặc ra tài khoản sàn theo ngày ghi nhận trong kỳ. Không gồm cộng ví, giữ tiền rút hay ghi nhận doanh thu nội bộ. Chênh lệch không phải lợi nhuận hoặc số dư ngân hàng." onHelp={setHelp} onPress={()=>open('Dòng tiền thực tế','CASH')} style={{flex:1}}>
            <View style={styles.cashTotals}><MiniMetric label="Tổng tiền vào" value={p.cashIncoming} Icon={ArrowDown} color={green} onPress={()=>open('Dòng tiền thực tế','CASH')}/><MiniMetric label="Tổng tiền ra" value={p.cashOutgoing} Icon={ArrowUp} color={red} onPress={()=>open('Dòng tiền thực tế','CASH')}/><MiniMetric label="Chênh lệch" value={p.cashNet} Icon={Equal}/></View>
            <FinanceCashChart days={o.daily} range={range}/>
          </FinanceCard></View>
          <View style={{flex:1,flexBasis:wide?0:'100%',minWidth:0}}><FinanceCard title="Cần xử lý" help="Các vấn đề thực tế đang cần xử lý, không phụ thuộc kỳ báo cáo lịch sử. Không tự giả định COD quá hạn hoặc thiếu nguồn tiền khi chưa có dữ liệu xác định." onHelp={setHelp} style={{flex:1}}>
            <View style={v.between}><Text style={v.muted}>Tình trạng hiện tại</Text>{issues.length>0&&<Text style={styles.issueCount}>{issues.length} vấn đề</Text>}</View>
            {attention.loading?<ActivityIndicator color={red}/>:attention.error?<View style={{gap:9}}><Text role="alert" style={{color:red}}>{attention.error}</Text><Pressable accessibilityRole="button" onPress={refresh}><Text style={{color:red}}>Thử lại</Text></Pressable></View>:issues.length?<ScrollView nestedScrollEnabled style={{maxHeight:240}}>{issues.map(issue=>{
              const Icon=issue.severity==='error'?TriangleAlert:BellRing;
              return <Pressable key={`${issue.section}/${issue.status}`} accessibilityRole="button" accessibilityLabel={`Xử lý ${issue.label}`} onPress={()=>open(issue.label,issue.section,issue.status,true)} style={({pressed})=>[styles.issue,{opacity:pressed?.7:1}]}><View style={[v.iconBox,{width:34,height:34,backgroundColor:issue.severity==='error'?'#FFF0F2':'#FFF6E9'}]}><Icon size={18} color={issue.severity==='error'?red:'#E68D24'}/></View><View style={{flex:1,gap:4}}><Text style={[v.label,{fontWeight:'600'}]}>{issue.label}</Text><Text style={v.muted}>{issue.section==='CARRIER_FEES'?'Kiểm tra khoản phí còn phải trả':issue.section==='SETTLEMENTS'?'Kiểm tra dữ liệu gốc của đơn':'Xem danh sách cần xử lý'}</Text></View><Text style={[v.amount,{fontSize:13}]}>{issue.amount!==0?money(issue.amount):`${issue.count} đơn`}</Text><ChevronRight size={13} color="#A1A6B4"/></Pressable>;
            })}</ScrollView>:<View style={[styles.clear,{flex:1}]}><CheckCircle2 size={28} color={green}/><Text style={v.label}>Không có vấn đề cần xử lý</Text></View>}
          </FinanceCard></View>
        </View>
        <View style={styles.bottom}>
          <View style={{flex:1,flexBasis:wide?0:'100%',minWidth:0}}><FinanceCard title="Thanh toán online và COD" onHelp={setHelp} style={{flex:1}}><FinanceResultChart days={insights.daily??[]} kind="payments"/></FinanceCard></View>
          <View style={{flex:1,flexBasis:wide?0:'100%',minWidth:0}}><FinanceCard title="Phí sàn và chi phí" onHelp={setHelp} style={{flex:1}}><FinanceResultChart days={insights.daily??[]} kind="economics"/></FinanceCard></View>
        </View>
        {!!insights.limitations?.length&&<View style={{gap:4,padding:8}}>{insights.limitations.map(note=><Text key={note} style={v.muted}>• {note}</Text>)}</View>}
      </>:null}
    </View>
    {!!help&&<StoreDialog visible title="Thông tin chỉ số" onClose={()=>setHelp('')}><Text style={{fontSize:14,lineHeight:23,color:colors.text}}>{help}</Text></StoreDialog>}
  </ScrollView>;
}
const styles=StyleSheet.create({page:{flex:1,backgroundColor:'#F5F6FB'},container:{padding:20,paddingBottom:24},content:{width:'100%',maxWidth:1500,alignSelf:'center',gap:12},heading:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',alignItems:'center',gap:12,marginBottom:2},title:{fontSize:22,lineHeight:30,fontWeight:'700',letterSpacing:-.6,color:'#161922'},subtitle:{fontSize:12,lineHeight:18,color:'#666D7C'},paymentGrid:{flexDirection:'row',flexWrap:'wrap',gap:12},middle:{flexDirection:'row',flexWrap:'wrap',alignItems:'stretch',gap:12},bottom:{flexDirection:'row',flexWrap:'wrap',alignItems:'stretch',gap:12},revenueGrid:{flexDirection:'row',flexWrap:'wrap',gap:10},revenueMetric:{flexGrow:1,flexBasis:180,minWidth:0,padding:10,borderRadius:10,flexDirection:'row',alignItems:'center',gap:12},revenueValue:{fontSize:21,lineHeight:28,fontWeight:'700',fontVariant:['tabular-nums']},expenses:{flexDirection:'row',flexWrap:'wrap',gap:12,paddingTop:0},period:{flexDirection:'row',alignItems:'center',gap:6,padding:7,borderRadius:7,backgroundColor:'#F6F7FB'},periodText:{fontSize:10,lineHeight:17,color:'#5E6575',flexShrink:1},cashTotals:{flexDirection:'row',flexWrap:'wrap',gap:12},loading:{minHeight:300,justifyContent:'center',alignItems:'center',gap:18},issue:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:9,borderBottomWidth:1,borderBottomColor:'#F0F1F5'},issueCount:{fontSize:10,lineHeight:18,fontWeight:'600',color:red,paddingHorizontal:8,paddingVertical:1,borderRadius:10,backgroundColor:'#FFF0F2'},clear:{minHeight:140,justifyContent:'center',alignItems:'center',gap:10}});
