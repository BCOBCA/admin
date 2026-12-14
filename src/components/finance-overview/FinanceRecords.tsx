import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { ArrowLeft, Search, FileSearch } from 'lucide-react-native';
import { StoreSelect } from '../stores/StoreControls';
import type { DateRange } from '../../features/dashboard';
import { financeOverviewQuery, financeStatusLabel, FINANCE_EXCEL_ENABLED } from '../../features/finance-overview';
import { useFinanceOverview } from '../../features/useFinanceOverview';
import { readCasePage } from '../../features/complaints';
import { colors } from '../../theme';
import { v } from './FinanceOverviewUI';
import { ShippingChargePanel } from './ShippingChargePanel';
import { exportFinanceWorkbook } from '../../services/finance-export';
import { FinanceStoreDetails } from './FinanceStoreDetails';
import type { FinanceSelection } from '../../features/finance-detail';
import { FinanceRecordRow, financeRowStyles } from './FinanceRecordRow';

const labels:Record<string,string>={RECEIVABLE:'Còn phải thu',NOT_SHIPPED:'Chưa phát sinh vận chuyển',CARRIER_ABSORBED:'GHN chịu phí',SETTLED:'Đã quyết toán',UNKNOWN:'Chưa rõ kết quả',NO_SETTLEMENT:'Chưa ghi nhận quyết toán',PAID:'Đã thanh toán',COMPLETED:'Hoàn tất',PENDING:'Chờ xử lý',APPROVED:'Đã duyệt',POSTED:'Đã ghi nhận',CONFIRMED:'Đã đối chiếu',PAYABLE:'Còn phải trả',AVAILABLE:'Khả dụng',DEBT:'Cần thu hồi',PROTECTION:'Trong thời gian bảo vệ',FINANCE_REVIEW:'Cần rà soát',READY_TO_SETTLE:'Đủ điều kiện quyết toán',WAITING_PAYMENT:'Chờ thanh toán',RETURN_HOLD:'Đang giữ do tranh chấp',CUSTOMER_PAID:'Khách đã thanh toán',EXCEPTION:'Có chênh lệch',REJECTED:'Đã từ chối'};
export function FinanceRecords({selection,range,onUpdated}:{selection:FinanceSelection;range:DateRange;onUpdated?:()=>void}){
  const [page,setPage]=useState(1),[search,setSearch]=useState(''),[retry,setRetry]=useState(0),[expanded,setExpanded]=useState<string|null>(null);
  const [notice,setNotice]=useState('');
  const [searchFocused,setSearchFocused]=useState(false);
  const [method,setMethod]=useState('ALL'),[type,setType]=useState(selection.transactionType??'ALL'),[status,setStatus]=useState(selection.status??'ALL'),[exporting,setExporting]=useState(false),[exportError,setExportError]=useState('');
  const wide=useWindowDimensions().width>=1280;
  const [focused,setFocused]=useState<{id:string;code:string;storeName:string}|null>(null);
  const query=financeOverviewQuery(range,page,search,status,selection.settledFeesOnly,{paymentMethod:method,transactionType:type,asOf:selection.asOf,storeId:selection.storeId});
  const path=selection.section==='STORES'?null:`/admin/marketplace-finance/records/${selection.section}?${query}`;
  const state=useFinanceOverview(path,readCasePage,retry);
  const payments=['PAYMENT_EVENTS','ONLINE_PAYMENTS','COD_PAYMENTS','COMPLETED_REFUNDS'].includes(selection.section);
  const economics=['ECONOMICS','COSTS','REVENUE','VOUCHER_COST'].includes(selection.section);
  const exportRows=async()=>{if(exporting)return;setExporting(true);setExportError('');try{await exportFinanceWorkbook(selection.section,query);}catch(error){setExportError(error instanceof Error?error.message:'Không xuất được báo cáo.');}finally{setExporting(false);}};
  const shippingSection=['CHARGES','CARRIER_FEES','UNASSIGNED_SHIPPING','SHIPPING_QUOTES','CARRIER_FEE_CREDITS'].includes(selection.section)||selection.section==='CARRIER_DEBTS';
  return <View style={styles.panel}>
    <View style={v.between}><Text role="heading" aria-level={2} style={v.title}>{focused?'Chi tiết phí GHN':selection.section==='STORES'?'Danh sách cửa hàng':'Chi tiết giao dịch'}</Text>{state.data&&!focused&&<Text style={styles.count}>{state.data.totalItems} giao dịch</Text>}</View>
    {focused?<>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại danh sách vận đơn" onPress={()=>{setFocused(null);setNotice('');}} style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:7}}><ArrowLeft size={16} color={colors.muted}/><Text style={v.label}>Danh sách vận đơn</Text></Pressable>
      <Text style={v.muted}>{focused.storeName} · {focused.code}</Text>
      {!!notice&&<Text role="status" style={[v.label,{color:'#159B5A'}]}>{notice}</Text>}
      <ShippingChargePanel key={focused.id} id={focused.id} onChanged={()=>{setNotice('Đã lưu và cập nhật số liệu tài chính.');setRetry(n=>n+1);onUpdated?.();}}/>
    </>:selection.section==='STORES'?<FinanceStoreDetails range={range} asOf={selection.asOf}/>:<>
    <Text style={v.muted}>{selection.current?'Các khoản cần xử lý hiện tại':'Tra cứu theo kỳ báo cáo đã chọn'}</Text>
    {selection.settledFeesOnly&&<Text style={v.muted}>Phí sàn theo ngày quyết toán; chi phí theo ngày ghi nhận nghĩa vụ. Các khoản điều chỉnh được theo dõi riêng.</Text>}
    {!!notice&&<Text role="status" style={[v.label,{color:'#159B5A'}]}>{notice}</Text>}
    <View style={[v.row,{flexWrap:'wrap',gap:10}]}>
      <View style={[styles.search,searchFocused&&{borderColor:colors.primary,backgroundColor:'#FFF'}]}><Search size={16} color="#9197A5"/><TextInput accessibilityLabel="Tìm chi tiết tài chính" placeholder="Tìm mã đơn, khách hàng, cửa hàng…" value={search} onFocus={()=>setSearchFocused(true)} onBlur={()=>setSearchFocused(false)} onChangeText={value=>{setSearch(value);setPage(1);}} style={{flex:1,minWidth:0,fontSize:12,color:colors.text,paddingVertical:9,outlineWidth:0}}/></View>
      {payments&&<StoreSelect label="Phương thức" value={method} options={[{key:'ALL',label:'Tất cả phương thức'},{key:'PAYOS',label:'Quét mã QR'},{key:'ONLINE',label:'Online'},{key:'COD',label:'COD'},{key:'WALLET',label:'Ví người dùng'},{key:'MOMO',label:'MoMo'},{key:'VNPAY',label:'VNPay'}]} onChange={value=>{setMethod(value);setPage(1);}}/>}
      {economics&&<StoreSelect label="Loại khoản tiền" value={type} options={[{key:'ALL',label:'Tất cả khoản tiền'},{key:'PLATFORM_FEE',label:'Phí sàn'},{key:'FEE_REVERSAL',label:'Điều chỉnh phí sàn'},{key:'PLATFORM_VOUCHER_COST',label:'Voucher sàn'},{key:'PLATFORM_SHIPPING_COST',label:'Vận chuyển sàn chịu'},{key:'AFFILIATE_COST',label:'Affiliate sàn chịu'},{key:'VOUCHER_COST_REVERSAL',label:'Điều chỉnh voucher'},{key:'AFFILIATE_COST_REVERSAL',label:'Điều chỉnh Affiliate'}]} onChange={value=>{setType(value);setPage(1);}}/>}
      {!payments&&!economics&&<StoreSelect label="Trạng thái" value={status} options={[{key:'ALL',label:'Tất cả trạng thái'},{key:'PENDING',label:'Chờ xử lý'},{key:'APPROVED',label:'Đã duyệt'},{key:'PAID',label:'Đã thanh toán'},{key:'COMPLETED',label:'Hoàn tất'},{key:'UNSETTLED',label:'Chưa quyết toán'},{key:'ACTIVE',label:'Đang xử lý'}]} onChange={value=>{setStatus(value);setPage(1);}}/>}
      {FINANCE_EXCEL_ENABLED&&<Pressable accessibilityRole="button" disabled={exporting} onPress={exportRows} style={{padding:10}}><Text style={[v.label,{color:colors.primary}]}>{exporting?'Đang xuất…':'Xuất Excel'}</Text></Pressable>}
    </View>
    {FINANCE_EXCEL_ENABLED&&!!exportError&&<Text role="alert" style={{color:colors.primary}}>{exportError}</Text>}
    {state.loading&&<View style={{padding:20,alignItems:'center'}}><ActivityIndicator color={colors.primary}/></View>}
    {!!state.error&&<View style={{gap:9}}><Text role="alert" style={{color:colors.primary}}>{state.error}</Text><Pressable accessibilityRole="button" onPress={()=>setRetry(n=>n+1)}><Text style={{color:colors.primary}}>Thử lại</Text></Pressable></View>}
    {state.data&&!state.loading&&<>
      {!state.data.items.length?<View style={styles.empty}><FileSearch size={30} color="#A6ADBA"/><Text style={[v.label,{fontWeight:'600'}]}>Chưa có giao dịch phù hợp</Text><Text style={v.muted}>Thử thay đổi kỳ báo cáo hoặc bộ lọc tìm kiếm.</Text></View>:<View>
        {wide&&<View style={[financeRowStyles.line,styles.tableHead]}><Text style={[financeRowStyles.order,v.muted]}>Giao dịch / Đơn hàng</Text><Text style={[financeRowStyles.partner,v.muted]}>Cửa hàng / Khách hàng</Text><Text style={[financeRowStyles.date,v.muted]}>Phương thức / Thời gian</Text><Text style={[financeRowStyles.status,v.muted]}>Trạng thái</Text><Text style={[financeRowStyles.amount,v.muted,{textAlign:'right'}]}>Số tiền</Text><View style={financeRowStyles.arrow}/></View>}
        {state.data.items.map(row=><FinanceRecordRow key={`${row.type}/${row.id}`} row={row} wide={wide} payments={payments} expanded={expanded===`${row.type}/${row.id}`} statusLabel={row.status==='AWAITING_INVOICE'?'Chờ đồng bộ phí GHN':row.status==='UNASSIGNED'?'Chờ phân bổ bên chịu phí':row.status==='CREDIT_RECEIVABLE'?'GHN cần hoàn phí':labels[row.status]??financeStatusLabel(row.status)} onPress={()=>{if(shippingSection&&!['COD_RECEIVABLE','COD_PERIOD_RECEIPT','CARRIER_PERIOD_PAYMENT'].includes(row.type)&&!row.type.startsWith('CARRIER_FEE_CONTROL'))setFocused({id:row.id,code:row.code,storeName:row.storeName});else setExpanded(expanded===`${row.type}/${row.id}`?null:`${row.type}/${row.id}`);}}/>)}
      </View>}
      <View style={[v.between,{paddingTop:4}]}><Pressable accessibilityRole="button" disabled={page<=1} onPress={()=>setPage(n=>n-1)} style={[styles.pagination,page<=1&&{opacity:.4}]}><Text style={v.label}>Trước</Text></Pressable><Text style={v.muted}>Trang {page} / {Math.max(1,Math.ceil(state.data.totalItems/state.data.pageSize))}</Text><Pressable accessibilityRole="button" disabled={page*state.data.pageSize>=state.data.totalItems} onPress={()=>setPage(n=>n+1)} style={[styles.pagination,page*state.data.pageSize>=state.data.totalItems&&{opacity:.4}]}><Text style={v.label}>Sau</Text></Pressable></View>
    </>}
    </>}
  </View>;
}
const styles=StyleSheet.create({panel:{backgroundColor:'#FFF',borderRadius:12,borderWidth:1,borderColor:'#E9ECF3',padding:16,gap:14,minWidth:0},count:{fontSize:11,lineHeight:18,color:'#727A8A',backgroundColor:'#F3F5F9',paddingHorizontal:8,paddingVertical:3,borderRadius:5},search:{flexGrow:1,flexBasis:240,minWidth:0,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:10,borderWidth:1,borderColor:'#E7EAF1',borderRadius:8,backgroundColor:'#FAFBFD'},tableHead:{backgroundColor:'#F6F7FA',paddingHorizontal:12,paddingVertical:10,borderRadius:6},empty:{alignItems:'center',justifyContent:'center',gap:9,minHeight:200,padding:20},pagination:{borderWidth:1,borderColor:'#E7EAF1',borderRadius:7,paddingHorizontal:14,paddingVertical:7,minHeight:34}});
