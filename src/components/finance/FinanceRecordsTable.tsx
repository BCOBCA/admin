import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { money } from '../../features/dashboard';
import { financeLabels, type FinancePage, type FinanceRecord } from '../../features/finance';
import { colors } from '../../theme';
import { Action, Badge, time } from './FinanceUI';

export function FinancePagination({page,total,pageSize,onPage}:{page:number;total:number;pageSize:number;onPage:(page:number)=>void}){return <View style={t.pagination}><Text style={t.muted}>{total?((page-1)*pageSize+1):0}–{Math.min(page*pageSize,total)} / {total} mục</Text><View style={t.actions}><Action title="Trước" disabled={page<=1} onPress={()=>onPage(page-1)} icon={<ChevronLeft size={14} color={colors.primary}/>}/><Text style={t.text}>Trang {page}</Text><Action title="Sau" disabled={page*pageSize>=total} onPress={()=>onPage(page+1)} icon={<ChevronRight size={14} color={colors.primary}/>} /></View></View>;}
export function FinanceRecordsTable({data,section,onSelect,onPage}:{data:FinancePage;section:string;onSelect:(row:FinanceRecord)=>void;onPage:(page:number)=>void}){
  const small=useWindowDimensions().width<760;
  const kind=section==='SETTLEMENTS'?'Quyết toán đơn hàng':section==='REFUNDS'?'Hoàn tiền':section==='WITHDRAWALS'?'Yêu cầu rút':null;
  return <View style={t.root}>{data.items.length?<>
    {small?data.items.map(row=><Pressable key={`${row.type}/${row.id}/${row.createdAt}`} accessibilityRole="button" accessibilityLabel={`Xem ${row.code}`} onPress={()=>onSelect(row)} style={({pressed})=>[t.mobileRow,pressed&&t.pressed]}>
      <View style={t.pagination}><Text style={t.code}>{row.code||row.reference||'Chi tiết giao dịch'}</Text><Badge status={row.status}/></View>
      <Text style={t.muted}>{row.category==='SUMMARY'?'Chỉ tiêu tổng hợp':financeLabels[row.type]??kind??row.type} · {row.storeName||'Toàn sàn'}</Text><Text style={t.amount}>{money(row.amount)}</Text>
      <Text numberOfLines={2} style={t.muted}>{row.reason}</Text><Text style={t.muted}>{time(row.createdAt)}</Text>
    </Pressable>):<ScrollView horizontal showsHorizontalScrollIndicator><View style={{minWidth:1040,flexGrow:1}}>
      <View style={t.header}>{['Mã / tham chiếu','Loại / nội dung','Đối tượng','Số tiền','Trạng thái','Thời gian',''].map((label,i)=><Text key={i} style={[t.heading,{flex:[1.4,2,1.1,1.1,1.05,1.1,.25][i],textAlign:i===3?'right':'left'}]}>{label}</Text>)}</View>
      {data.items.map(row=><Pressable key={`${row.type}/${row.id}/${row.createdAt}`} accessibilityRole="button" accessibilityLabel={`Xem ${row.code||row.reference}`} onPress={()=>onSelect(row)} style={({pressed})=>[t.row,pressed&&t.pressed]}>
        <View style={{flex:1.4,minWidth:0,gap:5}}><Text numberOfLines={2} style={t.code}>{row.code||row.reference||'—'}</Text>{row.reference!==row.code&&<Text numberOfLines={1} style={t.muted}>{row.reference}</Text>}</View>
        <View style={{flex:2,minWidth:0,gap:5}}><Text style={t.text}>{row.category==='SUMMARY'?'Chỉ tiêu tổng hợp':financeLabels[row.type]??kind??row.type}</Text><Text numberOfLines={2} style={t.muted}>{row.reason}</Text>{row.category&&<Text style={t.category}>{financeLabels[row.category]??row.category}</Text>}</View>
        <Text numberOfLines={2} style={[t.text,{flex:1.1,minWidth:0}]}>{row.storeName||'Toàn sàn'}</Text>
        <View style={{flex:1.1,minWidth:0,gap:5}}><Text style={t.amount}>{money(row.amount)}</Text>{section==='SETTLEMENTS'&&<Text style={[t.muted,{textAlign:'right'}]}>Phí: {money(row.feeAmount)}</Text>}</View>
        <View style={{flex:1.05,alignItems:'flex-start'}}><Badge status={section==='PAYMENTS'&&row.status==='PAID'?'CUSTOMER_PAID':row.status}/></View>
        <Text style={[t.muted,{flex:1.1}]}>{time(row.createdAt)}</Text><View style={{flex:.25,alignItems:'flex-end'}}><ArrowUpRight size={16} color={colors.muted}/></View>
      </Pressable>)}
    </View></ScrollView>}
  </>:<View style={t.empty}><Text style={t.text}>Chưa có giao dịch phù hợp</Text><Text style={t.muted}>Thử thay đổi kỳ báo cáo hoặc bộ lọc.</Text></View>}
    <FinancePagination page={data.page} total={data.totalItems} pageSize={data.pageSize} onPage={onPage}/>
  </View>;
}
const t=StyleSheet.create({root:{minWidth:0},header:{flexDirection:'row',gap:18,padding:14,backgroundColor:'#F7F7FA',borderRadius:6},heading:{fontSize:12,lineHeight:19,fontWeight:'600',color:colors.muted},row:{flexDirection:'row',alignItems:'center',gap:18,paddingHorizontal:14,paddingVertical:18,borderBottomWidth:1,borderBottomColor:colors.border},mobileRow:{paddingVertical:16,gap:8,borderBottomWidth:1,borderBottomColor:colors.border},text:{fontSize:13,lineHeight:21,color:colors.text},muted:{fontSize:12,lineHeight:19,color:colors.muted},code:{fontSize:13,lineHeight:21,color:colors.text,fontWeight:'600'},amount:{fontSize:14,lineHeight:22,color:colors.text,fontWeight:'600',textAlign:'right',fontVariant:['tabular-nums']},category:{fontSize:11,lineHeight:17,color:colors.muted},pagination:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',alignItems:'center',gap:12,paddingTop:14},actions:{flexDirection:'row',alignItems:'center',gap:10},empty:{paddingVertical:28,gap:6},pressed:{backgroundColor:colors.primarySoft}});
