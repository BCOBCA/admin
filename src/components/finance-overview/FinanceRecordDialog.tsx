import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { ArrowLeft, ChevronRight } from 'lucide-react-native';
import { StoreDialog } from '../stores/StoreControls';
import { money, type DateRange } from '../../features/dashboard';
import { financeOverviewQuery } from '../../features/finance-overview';
import { useFinanceOverview } from '../../features/useFinanceOverview';
import { readCasePage } from '../../features/complaints';
import { colors } from '../../theme';
import { v } from './FinanceOverviewUI';
import { ShippingChargePanel } from './ShippingChargePanel';

export type FinanceSelection={title:string;section:string;status?:string;current?:boolean;paymentSummary?:{gross:number;refunded:number;net:number}};
const labels:Record<string,string>={RECEIVABLE:'Còn phải thu',NOT_SHIPPED:'Chưa phát sinh vận chuyển',CARRIER_ABSORBED:'GHN chịu phí',SETTLED:'Đã quyết toán',UNKNOWN:'Chưa rõ kết quả',NO_SETTLEMENT:'Chưa ghi nhận quyết toán',PAID:'Đã thanh toán',COMPLETED:'Hoàn tất',PENDING:'Chờ xử lý',APPROVED:'Đã duyệt',POSTED:'Đã ghi nhận',CONFIRMED:'Đã đối chiếu',PAYABLE:'Còn phải trả',AVAILABLE:'Khả dụng',DEBT:'Cần thu hồi',PROTECTION:'Trong thời gian bảo vệ',FINANCE_REVIEW:'Cần rà soát',READY_TO_SETTLE:'Đủ điều kiện quyết toán',WAITING_PAYMENT:'Chờ thanh toán',RETURN_HOLD:'Đang giữ do tranh chấp',CUSTOMER_PAID:'Khách đã thanh toán',EXCEPTION:'Có chênh lệch',REJECTED:'Đã từ chối'};
export function FinanceRecordDialog({selection,range,onClose,onUpdated}:{selection:FinanceSelection;range:DateRange;onClose:()=>void;onUpdated?:()=>void}){
  const [page,setPage]=useState(1),[search,setSearch]=useState(''),[retry,setRetry]=useState(0),[expanded,setExpanded]=useState<string|null>(null);
  const [notice,setNotice]=useState('');
  const [focused,setFocused]=useState<{id:string;code:string;storeName:string}|null>(null);
  const path=`/admin/marketplace-finance/records/${selection.section}?${financeOverviewQuery(range,page,search,selection.status??'ALL')}`;
  const state=useFinanceOverview(path,readCasePage,retry);
  const shippingSection=['CHARGES','CARRIER_FEES','UNASSIGNED_SHIPPING','SHIPPING_QUOTES','CARRIER_FEE_CREDITS'].includes(selection.section)||selection.section==='CARRIER_DEBTS';
  return <StoreDialog visible title={focused?'Chi tiết phí GHN':selection.title} onClose={onClose} maxWidth={focused?760:640} contentKey={focused?.id??'records'}><View style={{gap:14}}>
    {focused?<>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại danh sách vận đơn" onPress={()=>{setFocused(null);setNotice('');}} style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:7}}><ArrowLeft size={16} color={colors.muted}/><Text style={v.label}>Danh sách vận đơn</Text></Pressable>
      <Text style={v.muted}>{focused.storeName} · {focused.code}</Text>
      {!!notice&&<Text role="status" style={[v.label,{color:'#159B5A'}]}>{notice}</Text>}
      <ShippingChargePanel key={focused.id} id={focused.id} onChanged={()=>{setNotice('Đã lưu và cập nhật số liệu tài chính.');setRetry(n=>n+1);onUpdated?.();}}/>
    </>:<>
    <Text style={v.muted}>{selection.current?'Tình trạng xử lý hiện tại':'Phạm vi dữ liệu thực tế'} · {range.from} – {range.to}</Text>
    {!!notice&&<Text role="status" style={[v.label,{color:'#159B5A'}]}>{notice}</Text>}
    {selection.paymentSummary&&<View style={{gap:7}}>
      <View style={v.between}><Text style={v.label}>Khách đã thanh toán trong kỳ</Text><Text style={v.amount}>{money(selection.paymentSummary.gross)}</Text></View>
      <View style={v.between}><Text style={v.label}>Đã hoàn tiền trong kỳ</Text><Text style={v.amount}>{money(selection.paymentSummary.refunded)}</Text></View>
      <View style={v.between}><Text style={v.label}>Thanh toán trừ hoàn tiền trong kỳ</Text><Text style={v.amount}>{money(selection.paymentSummary.net)}</Text></View>
      <Text style={v.muted}>Khoản hoàn có thể thuộc đơn thanh toán ở kỳ trước. Hoàn tiền không làm mất thanh toán gốc và chưa đồng nghĩa tiền ra khỏi ngân hàng sàn. Tổng trên áp dụng toàn kỳ; ô tìm kiếm bên dưới chỉ lọc danh sách giao dịch.</Text>
    </View>}
    <TextInput accessibilityLabel="Tìm chi tiết tài chính" placeholder="Tìm mã đơn, cửa hàng, tham chiếu…" value={search} onChangeText={value=>{setSearch(value);setPage(1);}} style={{borderWidth:1,borderColor:'#E5E8F0',padding:12,borderRadius:8,fontSize:13,color:colors.text}}/>
    {state.loading&&<View style={{padding:20,alignItems:'center'}}><ActivityIndicator color={colors.primary}/></View>}
    {!!state.error&&<View style={{gap:9}}><Text role="alert" style={{color:colors.primary}}>{state.error}</Text><Pressable accessibilityRole="button" onPress={()=>setRetry(n=>n+1)}><Text style={{color:colors.primary}}>Thử lại</Text></Pressable></View>}
    {state.data&&!state.loading&&<>
      {!state.data.items.length&&<Text style={[v.muted,{paddingVertical:20}]}>Chưa có dữ liệu phù hợp trong phạm vi này.</Text>}
      {state.data.items.map(row=><View key={`${row.type}/${row.id}`} style={{borderBottomWidth:1,borderBottomColor:'#EFF1F5',paddingVertical:11,gap:8}}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Chi tiết ${row.code}`} accessibilityState={{expanded:expanded===`${row.type}/${row.id}`}} onPress={()=>{if(shippingSection&&row.type!=='COD_RECEIVABLE')setFocused({id:row.id,code:row.code,storeName:row.storeName});else setExpanded(expanded===`${row.type}/${row.id}`?null:`${row.type}/${row.id}`);}} style={v.between}>
          <View style={{flex:1,gap:4}}><Text style={[v.label,{fontWeight:'600'}]}>{row.code||row.reference||selection.title}</Text><Text style={v.muted}>{row.storeName} · {row.status==='AWAITING_INVOICE'?'Chờ đồng bộ phí GHN':row.status==='UNASSIGNED'?'Chờ phân bổ bên chịu phí':row.status==='CREDIT_RECEIVABLE'?'GHN cần hoàn phí':labels[row.status]??row.status}</Text></View><Text style={v.amount}>{row.type==='SHIPPING_QUOTE'?`Báo giá ${money(row.secondaryAmount)}`:money(row.amount)}</Text><ChevronRight size={15} color={colors.muted}/>
        </Pressable>
        {expanded===`${row.type}/${row.id}`&&<View style={{gap:5}}><Text selectable style={v.label}>{row.reason||'Chưa có ghi chú.'}</Text><Text selectable style={v.muted}>Tham chiếu: {row.reference||'—'}</Text><Text style={v.muted}>{new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'}).format(new Date(row.createdAt))}</Text>{selection.section==='STORES'&&<Text style={v.label}>Chờ quyết toán: {money(row.secondaryAmount)} · Công nợ: {money(row.feeAmount)}</Text>}
          {(['CHARGES','CARRIER_FEES','UNASSIGNED_SHIPPING','SHIPPING_QUOTES','CARRIER_FEE_CREDITS'].includes(selection.section)||selection.section==='CARRIER_DEBTS'&&row.type!=='COD_RECEIVABLE')&&<ShippingChargePanel id={row.id} onChanged={()=>{setNotice('Đã cập nhật nghiệp vụ và tải lại số liệu.');setRetry(n=>n+1);onUpdated?.();}}/>}
        </View>}
      </View>)}
      <View style={v.between}><Pressable accessibilityRole="button" disabled={page<=1} onPress={()=>setPage(n=>n-1)} style={{padding:8,opacity:page<=1?.4:1}}><Text style={v.label}>Trước</Text></Pressable><Text style={v.muted}>Trang {page} · {state.data.totalItems} mục</Text><Pressable accessibilityRole="button" disabled={page*state.data.pageSize>=state.data.totalItems} onPress={()=>setPage(n=>n+1)} style={{padding:8,opacity:page*state.data.pageSize>=state.data.totalItems?.4:1}}><Text style={v.label}>Sau</Text></Pressable></View>
    </>}
    </>}
  </View></StoreDialog>;
}
