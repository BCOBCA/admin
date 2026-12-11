import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, CalendarDays, ChevronRight, FileSearch, TriangleAlert } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { DateRangePicker } from '../components/dashboard/DateRangePicker';
import { FinanceDetailSummary } from '../components/finance-overview/FinanceDetailSummary';
import { FinanceRecords } from '../components/finance-overview/FinanceRecords';
import { FinanceLoadingSkeleton, v, red } from '../components/finance-overview/FinanceOverviewUI';
import { financeDateRange, financeOverviewQuery, readFinanceOverviewData } from '../features/finance-overview';
import { readFinanceDetailRoute, type FinanceRouteParams } from '../features/finance-detail';
import type { Preset } from '../features/dashboard';
import { useFinanceOverview } from '../features/useFinanceOverview';

const presets:Preset[]=['today','yesterday','week','month','thisMonth','lastMonth','quarter','lastQuarter','year','lastYear','custom'];
export default function FinanceDetailScreen(){
  const params=useLocalSearchParams<FinanceRouteParams>();
  const [revision,setRevision]=useState(0),compact=useWindowDimensions().width<650;
  let route:ReturnType<typeof readFinanceDetailRoute>|undefined,error='';
  try{route=readFinanceDetailRoute(params);}catch(e){error=e instanceof Error?e.message:'Không mở được báo cáo.';}
  const path=route?.available?`/admin/marketplace-finance/insights?${financeOverviewQuery(route.available,1,'','ALL',true,{asOf:route.selection.asOf,storeId:route.selection.storeId})}`:null;
  const summary=useFinanceOverview(path,readFinanceOverviewData,revision);
  const back=()=>router.replace(route?.back??'/finance');
  const calendarLimit=[financeDateRange('year').to,financeDateRange('thisWeek').to].sort().at(-1)!;
  const preset=typeof params.preset==='string'&&presets.includes(params.preset as Preset)?params.preset as Preset:'custom';
  return <ScrollView style={styles.page} contentContainerStyle={[styles.container,compact&&{padding:12}]} keyboardShouldPersistTaps="handled">
    <View style={styles.content}>
      <View style={styles.breadcrumb}><Pressable accessibilityRole="link" onPress={back}><Text style={[v.label,{color:red}]}>Tài chính</Text></Pressable><ChevronRight size={13} color="#969BA8"/><Text style={[v.muted,{flexShrink:1}]}>{route?.selection.title??'Chi tiết báo cáo'}</Text></View>
      <View style={styles.header}>
        <View style={[v.row,{flex:1,minWidth:220,alignItems:'flex-start'}]}><Pressable accessibilityRole="button" accessibilityLabel="Quay lại tổng quan tài chính" onPress={back} style={styles.back}><ArrowLeft size={18} color="#515766"/></Pressable><View style={{flex:1,gap:5}}><Text role="heading" aria-level={1} style={styles.title}>{route?.selection.title??'Không mở được báo cáo'}</Text><Text style={styles.subtitle}>{route?.description??'Kiểm tra lại đường dẫn hoặc quay về tổng quan tài chính.'}</Text></View></View>
        {route&&<View style={{maxWidth:'100%'}}><DateRangePicker range={route.range} preset={preset} presets={presets} maxDays={366} maxDate={calendarLimit} labels={{year:'Năm nay',custom:'Tùy chỉnh'}} onChange={(range,key)=>{const selected=key==='custom'?range:financeDateRange(key);router.setParams({from:selected.from,to:selected.to,preset:key,asOf:undefined,current:undefined});}}/></View>}
      </View>
      {!!(summary.data||route?.selection.asOf)&&<View style={styles.meta}><CalendarDays size={13} color="#828897"/><Text style={v.muted}>Dữ liệu đến {new Date(summary.data?.overview.asOf??route!.selection.asOf!).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} · UTC+7</Text></View>}
      {error?<View style={styles.notice}><TriangleAlert size={26} color={red}/><Text style={v.label}>{error}</Text><Pressable accessibilityRole="button" onPress={back}><Text style={[v.label,{color:red}]}>Về tổng quan tài chính</Text></Pressable></View>:!route?.available?<View style={styles.notice}><FileSearch size={30} color="#9A9FAD"/><Text style={v.label}>Kỳ báo cáo chưa bắt đầu</Text></View>:summary.loading?<FinanceLoadingSkeleton/>:summary.error?<View role="alert" style={styles.notice}><TriangleAlert size={26} color={red}/><Text style={v.label}>{summary.error}</Text><Pressable accessibilityRole="button" onPress={()=>setRevision(n=>n+1)}><Text style={[v.label,{color:red}]}>Thử lại</Text></Pressable></View>:summary.data?<>
        <FinanceDetailSummary section={route.selection.section} data={summary.data}/>
        <FinanceRecords key={`${route.selection.section}/${route.available.from}/${route.available.to}/${summary.data.overview.asOf}`} selection={{...route.selection,asOf:summary.data.overview.asOf}} range={route.available} onUpdated={()=>{router.setParams({asOf:undefined});setRevision(n=>n+1);}}/>
      </>:null}
    </View>
  </ScrollView>;
}
const styles=StyleSheet.create({page:{flex:1,backgroundColor:'#F5F6FB'},container:{padding:20,paddingBottom:32},content:{width:'100%',maxWidth:1500,alignSelf:'center',gap:16},breadcrumb:{flexDirection:'row',alignItems:'center',gap:8},header:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:16},title:{fontSize:22,lineHeight:30,fontWeight:'700',color:'#191D26',letterSpacing:-.4},subtitle:{fontSize:12,lineHeight:19,color:'#747B89'},back:{width:36,height:36,borderRadius:9,borderWidth:1,borderColor:'#E6E9F0',backgroundColor:'#FFF',alignItems:'center',justifyContent:'center'},meta:{flexDirection:'row',alignItems:'center',gap:6},notice:{minHeight:220,backgroundColor:'#FFF',borderWidth:1,borderColor:'#E9ECF3',borderRadius:12,padding:24,gap:12,alignItems:'center',justifyContent:'center'}});
