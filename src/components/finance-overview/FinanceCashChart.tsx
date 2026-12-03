import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChartColumn } from 'lucide-react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { addDays, compact, money, niceCeiling, type DateRange } from '../../features/dashboard';
import type { FinanceDay } from '../../features/finance-overview';
import { green, red, v } from './FinanceOverviewUI';

export function FinanceCashChart({days,range}:{days:FinanceDay[];range:DateRange}){
  const [width,setWidth]=useState(600),[selected,setSelected]=useState<string|null>(null);
  const active=days.some(d=>d.cashReceived!==0||d.cashOutgoing!==0),max=niceCeiling(Math.max(1,...days.flatMap(d=>[d.cashReceived,d.cashOutgoing])));
  const count=Math.max(1,Math.round((Date.parse(range.to)-Date.parse(range.from))/86400000)+1),axisDays=Array.from({length:count},(_,i)=>addDays(range.from,i));
  const left=42,right=width-14,top=12,bottom=130,step=(right-left)/count,y=(amount:number)=>bottom-amount/max*(bottom-top),tick=Math.max(1,Math.ceil(count/(width<400?4:7)));
  const x=(date:string)=>left+step*((Date.parse(date)-Date.parse(range.from))/86400000+.5);
  const point=days.find(d=>d.date===selected);
  return <View style={{gap:9}}>
    <View onLayout={e=>setWidth(Math.max(240,e.nativeEvent.layout.width))} style={{height:150,justifyContent:'center'}}>
      {active?<Svg width="100%" height={150} viewBox={`0 0 ${width} 150`} accessibilityLabel="Biểu đồ tiền thực vào và thực ra">
        {[0,.25,.5,.75,1].map(f=><Line key={f} x1={left} x2={right} y1={y(max*f)} y2={y(max*f)} stroke="#EFF1F6"/>)}
        {[0,.5,1].map(f=><SvgText key={f} x={left-8} y={y(max*f)+3} textAnchor="end" fontSize={9} fill="#7C8392">{compact(max*f)}</SvgText>)}
        {[{key:'cashReceived' as const,color:green},{key:'cashOutgoing' as const,color:red}].map(line=><Polyline key={line.key} points={days.map(d=>`${x(d.date)},${y(d[line.key])}`).join(' ')} stroke={line.color} strokeWidth={2.3} fill="none"/>)}
        {days.length===1&&<><Circle cx={x(days[0].date)} cy={y(days[0].cashReceived)} r={4} fill={green}/><Circle cx={x(days[0].date)} cy={y(days[0].cashOutgoing)} r={4} fill={red}/></>}
      </Svg>:<View style={{height:150,justifyContent:'center',alignItems:'center',gap:12}}>
        {[20,50,80,110,140].map(top=><View key={top} style={{position:'absolute',top,left:0,right:0,height:1,backgroundColor:'#F0F2F7'}}/>)}
        <View style={{backgroundColor:'#FFF',paddingHorizontal:18,alignItems:'center',gap:9}}><ChartColumn size={36} color="#DCE1ED" strokeWidth={1.4}/><Text style={v.label}>Chưa có phát sinh trong kỳ</Text></View>
      </View>}
    </View>
    <View style={v.between}>{axisDays.map((date,i)=>i%tick===0||i===axisDays.length-1?<Pressable key={date} accessibilityRole="button" accessibilityLabel={`Xem dòng tiền ngày ${date}`} disabled={!days.some(d=>d.date===date)} accessibilityState={{disabled:!days.some(d=>d.date===date)}} onPress={()=>setSelected(date)} style={{paddingVertical:5,opacity:days.some(d=>d.date===date)?1:.5}}><Text style={v.muted}>{date.slice(8)}/{date.slice(5,7)}</Text></Pressable>:null)}</View>
    {point&&<Text accessibilityLiveRegion="polite" style={v.muted}>{point.date} · Tiền vào {money(point.cashReceived)} · Tiền ra {money(point.cashOutgoing)}</Text>}
    <View style={[v.row,{justifyContent:'center',gap:24}]}>{[{label:'Tiền vào',color:green},{label:'Tiền ra',color:red}].map(item=><View key={item.label} style={v.row}><View style={{width:9,height:9,borderRadius:2,backgroundColor:item.color}}/><Text style={v.tinyLabel}>{item.label}</Text></View>)}</View>
  </View>;
}
