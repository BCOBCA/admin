import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { money, formatDate } from '../../features/dashboard';
import { financeChartBuckets, type FinanceAnalyticDay } from '../../features/finance-overview';
import { v, green, red } from './FinanceOverviewUI';

export function FinanceResultChart({days,kind}:{days:FinanceAnalyticDay[];kind:'payments'|'economics'}){
  const [selected,setSelected]=useState<string|null>(null);
  const buckets=financeChartBuckets(days),fields=kind==='payments'?['online','cod'] as const:['revenue','cost'] as const;
  const labels=kind==='payments'?['Online','COD']:['Phí sàn đã quyết toán','Chi phí đã ghi nhận'];
  const colors=kind==='payments'?['#347FF2','#F18424']:[green,red];
  const max=Math.max(1,...buckets.flatMap(d=>fields.map(f=>Math.abs(d[f]))));
  const active=buckets.some(d=>fields.some(f=>d[f]!==0));const point=buckets.find(d=>d.date===selected);
  return <View style={{gap:10}}>
    <View style={[v.row,{flexWrap:'wrap'}]}>{labels.map((label,i)=><View key={label} style={[v.row,{gap:5}]}><View style={{width:8,height:8,borderRadius:2,backgroundColor:colors[i]}}/><Text style={v.muted}>{label}</Text></View>)}</View>
    {!active?<View style={{minHeight:140,alignItems:'center',justifyContent:'center'}}><Text style={v.muted}>Chưa có phát sinh trong kỳ</Text></View>:<>
      <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{minWidth:'100%',paddingBottom:6}}>
        <View style={{flexDirection:'row',flexGrow:1,minHeight:166}}>{buckets.map(day=><Pressable key={day.date} accessibilityRole="button" accessibilityLabel={`${formatDate(day.date)}: ${labels[0]} ${money(day[fields[0]])}, ${labels[1]} ${money(day[fields[1]])}`} onPress={()=>setSelected(day.date)} style={{flex:1,minWidth:34,paddingHorizontal:3,backgroundColor:day.date===selected?'#F5F6FB':'transparent',borderRadius:4}}>
          <View style={{height:136,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:3,borderBottomWidth:1,borderColor:'#E8EBF2'}}>
            {fields.map((field,i)=><View key={field} style={{height:126,width:9,justifyContent:'center'}}><View style={{height:1,backgroundColor:'#E8EBF2',position:'absolute',top:63,width:12,left:-2}}/><View style={{position:'absolute',width:9,borderRadius:2,backgroundColor:colors[i],height:Math.max(day[field]===0?0:2,Math.abs(day[field])/max*58),bottom:day[field]>=0?63:undefined,top:day[field]<0?63:undefined}}/></View>)}
          </View><Text style={[v.muted,{fontSize:9,textAlign:'center'}]}>{day.date.slice(8)}/{day.date.slice(5,7)}</Text>
        </Pressable>)}</View>
      </ScrollView>
      <Text style={v.muted}>{point?`${formatDate(point.date)} · ${labels[0]}: ${money(point[fields[0]])} · ${labels[1]}: ${money(point[fields[1]])}`:'Chọn cột để xem số tiền. Kỳ dài được nhóm theo tuần hoặc tháng.'}</Text>
    </>}
  </View>;
}
