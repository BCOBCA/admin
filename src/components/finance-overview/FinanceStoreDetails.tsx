import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { StoreLogo } from '../stores/StoreControls';
import { financeOverviewQuery, financeStatusLabel, readFinanceStorePage, FINANCE_EXCEL_ENABLED } from '../../features/finance-overview';
import { readCasePage } from '../../features/complaints';
import { money, type DateRange } from '../../features/dashboard';
import { useFinanceOverview } from '../../features/useFinanceOverview';
import { exportFinanceWorkbook } from '../../services/finance-export';
import { v, red } from './FinanceOverviewUI';

type HistoryPage={items:{id:string;action:string;reason:string;createdAt:string}[];page:number;pageSize:number;totalItems:number};
function readHistory(value:unknown):HistoryPage{
  const p=value as HistoryPage;
  if(!p||!Array.isArray(p.items)||!p.items.every(e=>typeof e.id==='string'&&typeof e.action==='string'&&typeof e.reason==='string'&&Number.isFinite(Date.parse(e.createdAt)))||!Number.isInteger(p.totalItems)||!Number.isInteger(p.pageSize))throw new Error('Không tải được lịch sử cửa hàng.');
  return p;
}
export function FinanceStoreDetails({range,asOf}:{range:DateRange;asOf?:string}){
  const [page,setPage]=useState(1),[search,setSearch]=useState(''),[focus,setFocus]=useState<{id:string;name:string}|null>(null),[tab,setTab]=useState<'pending'|'history'>('pending'),[detailPage,setDetailPage]=useState(1),[revision,setRevision]=useState(0),[exporting,setExporting]=useState(false),[error,setError]=useState('');
  const query=financeOverviewQuery(range,page,search,'ALL',true,{asOf});
  const stores=useFinanceOverview(focus?null:`/admin/marketplace-finance/shops/portfolio?${query}`,readFinanceStorePage,revision);
  const detailsQuery=financeOverviewQuery(range,detailPage,'',tab==='pending'?'UNSETTLED':'ALL',true,{asOf,storeId:focus?.id});
  const pending=useFinanceOverview(focus&&tab==='pending'?`/admin/marketplace-finance/records/SETTLEMENTS?${detailsQuery}`:null,readCasePage,revision);
  const history=useFinanceOverview(focus&&tab==='history'?`/admin/marketplace-finance/shops/${focus.id}/history?${detailsQuery}`:null,readHistory,revision);
  const active=focus?(tab==='pending'?pending:history):stores;
  const exportRows=async()=>{setExporting(true);setError('');try{await exportFinanceWorkbook(focus?(tab==='history'?'SHOP_HISTORY':'SETTLEMENTS'):'STORES',focus?detailsQuery:query);}catch(e){setError(e instanceof Error?e.message:'Không xuất được báo cáo.');}finally{setExporting(false);}};
  return <View style={{gap:12}}>
    {focus?<><Pressable accessibilityRole="button" onPress={()=>{setFocus(null);setDetailPage(1);}}><Text style={[v.label,{color:red}]}>← Danh sách cửa hàng</Text></Pressable><Text style={[v.label,{fontWeight:'700'}]}>{focus.name}</Text><View style={v.row}>{(['pending','history'] as const).map(key=><Pressable key={key} accessibilityRole="button" accessibilityState={{selected:tab===key}} onPress={()=>{setTab(key);setDetailPage(1);}} style={{padding:8,backgroundColor:tab===key?'#FFF0F2':'#F6F7FB',borderRadius:6}}><Text style={v.label}>{key==='pending'?'Đơn chờ quyết toán':'Lịch sử giao dịch'}</Text></Pressable>)}</View></>:<TextInput accessibilityLabel="Tìm cửa hàng tài chính" placeholder="Tìm tên cửa hàng" value={search} onChangeText={text=>{setSearch(text);setPage(1);}} style={{padding:10,borderWidth:1,borderColor:'#E6E8F0',borderRadius:7,fontSize:12}}/>}
    {FINANCE_EXCEL_ENABLED&&<Pressable accessibilityRole="button" disabled={exporting} onPress={exportRows}><Text style={[v.label,{color:red}]}>{exporting?'Đang xuất…':'Xuất Excel'}</Text></Pressable>}
    {FINANCE_EXCEL_ENABLED&&!!error&&<Text role="alert" style={{color:red}}>{error}</Text>}
    {active.loading?<ActivityIndicator color={red}/>:active.error?<View><Text role="alert" style={{color:red}}>{active.error}</Text><Pressable accessibilityRole="button" onPress={()=>setRevision(n=>n+1)}><Text style={v.label}>Thử lại</Text></Pressable></View>:<>
      {!focus&&stores.data?.items.map(shop=><Pressable key={shop.storeId} accessibilityRole="button" accessibilityLabel={`Xem tài chính ${shop.storeName}`} onPress={()=>{setFocus({id:shop.storeId,name:shop.storeName});setDetailPage(1);setTab('pending');}} style={{gap:9,paddingVertical:12,borderBottomWidth:1,borderColor:'#EEF0F5'}}>
        <View style={v.row}><StoreLogo store={{name:shop.storeName,logoUrl:shop.logoUrl}} size={30}/><Text style={[v.label,{fontWeight:'700',flex:1}]}>{shop.storeName}</Text></View>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>{[['Chờ quyết toán',shop.pending],['Đã quyết toán trong kỳ',shop.settledInPeriod],['Đang yêu cầu rút',shop.reserved],['Đã chuyển khoản trong kỳ',shop.paidInPeriod],['Công nợ cần thu hồi',shop.debt]].map(([label,amount])=><View key={label} style={{flexBasis:'45%',flexGrow:1,gap:3}}><Text style={v.muted}>{label}</Text><Text style={[v.amount,{textAlign:'left'}]}>{money(amount as number)}</Text></View>)}</View>
      </Pressable>)}
      {focus&&tab==='pending'&&pending.data?.items.map(row=><View key={row.id} style={{gap:5,paddingVertical:8,borderBottomWidth:1,borderColor:'#EEF0F5'}}><View style={v.between}><Text style={v.label}>{row.code}</Text><Text style={v.amount}>{money(row.amount)}</Text></View><Text style={v.muted}>{financeStatusLabel(row.status)} · {row.reason}</Text></View>)}
      {focus&&tab==='history'&&history.data?.items.map(row=><View key={row.id} style={{gap:5,paddingVertical:8,borderBottomWidth:1,borderColor:'#EEF0F5'}}><Text style={v.label}>{row.action}</Text><Text style={v.muted}>{row.reason}</Text><Text style={v.muted}>{new Date(row.createdAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</Text></View>)}
      {active.data?.items.length===0&&<Text style={v.muted}>Chưa có dữ liệu phù hợp trong kỳ.</Text>}
      {!!active.data&&<View style={v.between}><Pressable accessibilityRole="button" disabled={(focus?detailPage:page)<=1} onPress={()=>focus?setDetailPage(n=>n-1):setPage(n=>n-1)} style={{padding:8}}><Text style={v.label}>Trước</Text></Pressable><Text style={v.muted}>Trang {focus?detailPage:page} · {active.data.totalItems} mục</Text><Pressable accessibilityRole="button" disabled={(focus?detailPage:page)*active.data.pageSize>=active.data.totalItems} onPress={()=>focus?setDetailPage(n=>n+1):setPage(n=>n+1)} style={{padding:8}}><Text style={v.label}>Sau</Text></Pressable></View>}
    </>}
  </View>;
}
