import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { ChevronDown, ChevronUp, Ticket } from 'lucide-react-native';
import { money, type DateRange } from '../../features/dashboard';
import { readReferralFinance, referralFinanceLabels, referralFinanceRewardLabel } from '../../features/referral-finance';
import { useFinanceOverview } from '../../features/useFinanceOverview';
import { colors } from '../../theme';
import { FinanceCard, ValueRow, red, v } from './FinanceOverviewUI';

export function ReferralRewardFinancePanel({range,revision,onHelp}:{range:DateRange;revision:number;onHelp:(message:string)=>void}){
  const [page,setPage]=useState(1),[search,setSearch]=useState(''),[type,setType]=useState('ALL'),[retry,setRetry]=useState(0),[expanded,setExpanded]=useState<string|null>(null);
  const query=new URLSearchParams({from:range.from,to:range.to,page:String(page),pageSize:'8',search,status:type});
  const state=useFinanceOverview(`/admin/finance/referral-rewards?${query}`,readReferralFinance,revision+retry);
  const report=state.data??state.previousData,t=report?.totals;
  return <FinanceCard title="Voucher thưởng giới thiệu" Icon={Ticket} onHelp={onHelp} help="Giá trị đã cấp, giá trị hết hạn và giá trị chưa dùng là mệnh giá hoặc giá trị trần voucher. Chi phí chỉ ghi nhận theo trợ giá thực tế trên đơn hàng; các khoản này đã nằm trong chi phí voucher hoặc vận chuyển của tổng quan.">
    {state.loading&&!report?<ActivityIndicator color={red}/>:state.error?<View style={{gap:8}}><Text role="alert" style={{color:red}}>{state.error}</Text><Pressable accessibilityRole="button" onPress={()=>setRetry(n=>n+1)} style={{minHeight:40,justifyContent:'center'}}><Text style={{color:red}}>Thử lại</Text></Pressable></View>:t&&report?<>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:24}}>
        <View style={{flexGrow:1,flexBasis:260}}><ValueRow label={`Đã cấp (${t.issuedCount} voucher)`} value={t.issuedFaceValue} onHelp={onHelp}/><ValueRow label="Trợ giá đã sử dụng" value={t.usedSubsidy} onHelp={onHelp}/><ValueRow label="Chi phí đã hoàn nhập" value={t.refundedSubsidy} onHelp={onHelp}/></View>
        <View style={{flexGrow:1,flexBasis:260}}><ValueRow label="Chi phí thưởng thực tế" value={t.netExpense} onHelp={onHelp}/><ValueRow label={`Hết hạn chưa dùng (${t.expiredUnusedCount})`} value={t.expiredUnusedFaceValue} onHelp={onHelp}/><ValueRow label={`Còn hiệu lực chưa dùng (${t.outstandingCount})`} value={t.outstandingFaceValue} onHelp={onHelp}/>{t.heldUnusedCount>0&&<ValueRow label={`Đang tạm giữ (${t.heldUnusedCount})`} value={t.heldUnusedFaceValue} onHelp={onHelp}/>}</View>
      </View>
      <Text style={v.muted}>Chi phí thực tế đã nằm trong tổng quan, không cộng thêm lần nữa. Mệnh giá chưa dùng không phải tiền mặt đã chi; đối chiếu theo hạn cuối kỳ và trạng thái hiện có. Voucher tạm giữ được theo dõi riêng, voucher thu hồi không tính vào số còn dùng.</Text>
      {state.loading&&<View style={{gap:6}}><ActivityIndicator color={red}/><Text style={v.muted}>Đang cập nhật bộ lọc; số liệu dưới đây thuộc lần tải trước.</Text></View>}
      {report.warnings.map(w=><Text key={w} role="alert" style={{color:'#9B6210',fontSize:12,lineHeight:19}}>{w}</Text>)}
      {t.unallocatedExpense!==0&&<Text style={{color:'#9B6210',fontSize:12}}>Giá trị nguồn trợ giá cần đối chiếu: {money(t.unallocatedExpense)}.</Text>}
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{['ALL','ISSUED','USED_SUBSIDY','REFUND_REVERSAL','EXPIRED_UNUSED'].map(key=><Pressable key={key} accessibilityRole="button" accessibilityState={{selected:type===key}} onPress={()=>{setType(key);setPage(1);}} style={{minHeight:36,paddingHorizontal:10,justifyContent:'center',borderRadius:6,backgroundColor:type===key?'#FFF0F2':'#F5F6F9'}}><Text style={{fontSize:12,color:type===key?red:colors.text}}>{key==='ALL'?'Tất cả':referralFinanceLabels[key]}</Text></Pressable>)}</View>
      <TextInput accessibilityLabel="Tìm kỳ thưởng, mã voucher hoặc đơn hàng" placeholder="Tìm kỳ thưởng, mã voucher hoặc đơn hàng" value={search} onChangeText={text=>{setSearch(text);setPage(1);}} style={{borderWidth:1,borderColor:'#E5E7ED',borderRadius:7,minHeight:40,paddingHorizontal:11,fontSize:13,color:colors.text}}/>
      {!report.rows.items.length?<Text style={v.muted}>Chưa có sự kiện thưởng giới thiệu trong phạm vi này.</Text>:report.rows.items.map(row=><View key={row.id} style={{borderTopWidth:1,borderTopColor:'#ECEEF3',paddingVertical:9,gap:7}}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Xem nguồn ${row.voucherCode}`} accessibilityState={{expanded:expanded===row.id}} onPress={()=>setExpanded(expanded===row.id?null:row.id)} style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:10}}>
          <View style={{flex:1,gap:4}}><Text style={v.label}>{referralFinanceLabels[row.type]??row.type} · {row.voucherCode}</Text><Text style={v.muted}>{row.periodType==='ANNUAL_RANK'?'Năm':'Kỳ'} {row.month} · {referralFinanceRewardLabel(row)}{row.orderCode?` · ${row.orderCode}`:''}</Text></View>
          <Text style={v.amount}>{money(row.type==='ISSUED'||row.type==='EXPIRED_UNUSED'?row.faceValue:row.expenseAmount)}</Text>{expanded===row.id?<ChevronUp size={15} color={colors.muted}/>:<ChevronDown size={15} color={colors.muted}/>}</Pressable>
        {expanded===row.id&&<View style={{gap:4,padding:10,backgroundColor:'#F7F8FB',borderRadius:6}}><Text selectable style={v.muted}>Thời điểm: {new Date(row.occurredAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</Text><Text selectable style={v.muted}>Kỳ: {row.periodId}</Text><Text selectable style={v.muted}>Nhóm thưởng: {row.grantId}</Text><Text selectable style={v.muted}>Voucher: {row.voucherId}</Text>{row.orderId&&<Text selectable style={v.muted}>Đơn hàng: {row.orderId}</Text>}<Text selectable style={v.muted}>Chứng từ nguồn: {row.sourceReference}</Text></View>}
      </View>)}
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Pressable accessibilityRole="button" disabled={page<=1} onPress={()=>setPage(p=>p-1)} style={{minHeight:40,justifyContent:'center',opacity:page<=1?.4:1}}><Text style={{color:red}}>Trang trước</Text></Pressable><Text style={v.muted}>Trang {page}/{Math.max(1,report.rows.totalPages)} · {report.rows.totalItems} sự kiện</Text><Pressable accessibilityRole="button" disabled={page>=report.rows.totalPages} onPress={()=>setPage(p=>p+1)} style={{minHeight:40,justifyContent:'center',opacity:page>=report.rows.totalPages?.4:1}}><Text style={{color:red}}>Trang sau</Text></Pressable></View>
    </>:null}
  </FinanceCard>;
}
