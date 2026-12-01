import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Info } from 'lucide-react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { compact, money } from '../../features/dashboard';
import type { FinanceInsights, FinanceAlert } from '../../features/finance';
import { colors } from '../../theme';
import { Panel } from './FinanceUI';

export function FinanceMetric({label,value,help,onPress}:{label:string;value:number|null;help?:string;onPress?:()=>void}){
  const [explaining,setExplaining]=useState(false);
  return <View style={f.metric}><View style={f.between}><Text style={f.label}>{label}</Text>{help&&<Pressable accessibilityRole="button" accessibilityLabel={`Giải thích ${label}`} accessibilityState={{expanded:explaining}} onPress={()=>setExplaining(v=>!v)} style={f.info}><Info size={15} color={colors.muted}/></Pressable>}</View>
    {onPress?<Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value===null?'Chưa có dữ liệu':money(value)}. Xem chi tiết`} onPress={onPress}><Text style={f.value}>{value===null?'—':money(value)}</Text></Pressable>:<Text style={f.value}>{value===null?'—':money(value)}</Text>}
    {value===null&&<Text style={f.caption}>Chưa đủ dữ liệu ghi nhận</Text>}{explaining&&<Text style={f.caption}>{help}</Text>}
  </View>;
}
export function FinancePerformance({data,compactView=false}:{data:FinanceInsights;compactView?:boolean}){
  const p=data.performance;
  return <Panel title={compactView?'Doanh thu và chi phí trong kỳ':'Kết quả hoạt động của sàn'}>
    <View style={f.grid}>
      <FinanceMetric label="Doanh thu phí sàn" value={p.revenueNet} help="Phí theo snapshot từng đơn, sau hoàn nhập phí. Không trừ voucher sàn vào chỉ số này."/>
      <FinanceMetric label="Cửa hàng được hưởng" value={p.shopEarnings} help="Quyền lợi shop phát sinh trong kỳ sau điều chỉnh, bao gồm phần được sàn tài trợ. Không phải tiền đã chuyển ngân hàng."/>
      <FinanceMetric label="Phí vận chuyển phát sinh" value={data.overview.period.shippingTotal} help="Gồm phí của mọi bên chịu; chỉ phần sàn chịu được tính vào chi phí sàn."/>
      <FinanceMetric label="Kết quả hoạt động tạm tính" value={p.operatingResult} help="Doanh thu sau điều chỉnh trừ các chi phí đã ghi nhận. Chưa phải lợi nhuận ròng hoặc số dư ngân hàng."/>
    </View>
    {!compactView&&<><View style={f.grid}>
      <FinanceMetric label="Voucher sàn tài trợ" value={p.voucherCost}/><FinanceMetric label="Vận chuyển sàn chịu" value={p.shippingCost}/>
      <FinanceMetric label="Hoa hồng Affiliate" value={p.affiliateCost} help="Chi phí hoa hồng ghi sổ sau hoàn nhập; không đồng nghĩa tiền đã trả Affiliate."/>
      {p.paymentFees!==null&&<FinanceMetric label="Phí thanh toán online" value={p.paymentFees}/>} {p.otherCost!==null&&<FinanceMetric label="Chi phí khác" value={p.otherCost}/>}
      <FinanceMetric label="Tổng chi phí đã ghi nhận" value={p.totalRecordedCost}/>
    </View><View style={f.between}><Text style={f.caption}>Phí trước điều chỉnh: {money(p.revenueRecognized)} · Điều chỉnh: {money(p.revenueAdjustments)}</Text><Text style={f.caption}>Chi phí / doanh thu: {p.costRevenueRatio===null?'Chưa có cơ sở tính':`${p.costRevenueRatio.toLocaleString('vi-VN',{maximumFractionDigits:2})}%`}</Text></View></>}
  </Panel>;
}
export function FinanceAttention({alerts,onNavigate}:{alerts:FinanceAlert[];onNavigate:(section:string,status:string)=>void}){
  return <Panel title="Cần xử lý">{alerts.length?alerts.map(a=><Pressable key={a.key} accessibilityRole="button" onPress={()=>onNavigate(a.section,a.status)} style={({pressed})=>[f.alert,{borderLeftColor:a.severity==='error'?'#C72B37':'#BA7C19',opacity:pressed?.7:1}]}>
    <View style={f.flex}><Text style={f.body}>{a.label}</Text>{a.count>0&&<Text style={f.caption}>{a.count} mục cần kiểm tra</Text>}</View>{a.amount!==0&&<Text style={f.amount}>{money(a.amount)}</Text>}<ArrowRight size={16} color={colors.muted}/>
  </Pressable>):<Text style={f.caption}>Không có khoản cần xử lý từ dữ liệu đã ghi nhận tại thời điểm báo cáo.</Text>}</Panel>;
}
export function FinanceCoverage({data}:{data:FinanceInsights}){
  const [expanded,setExpanded]=useState(false);
  return <View style={f.coverage}><Pressable accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>setExpanded(v=>!v)} style={f.between}><Text style={f.caption}>Phạm vi dữ liệu · {data.limitations.length} lưu ý về số liệu chưa được hỗ trợ</Text><Info size={16} color={colors.muted}/></Pressable>{expanded&&data.limitations.map(note=><Text key={note} style={f.caption}>• {note}</Text>)}</View>;
}
function Series({title,days,lines}:{title:string;days:string[];lines:{label:string;color:string;values:number[]}[]}){
  const [width,setWidth]=useState(520),[selected,setSelected]=useState<number|null>(null);
  const values=lines.flatMap(l=>l.values),low=Math.min(0,...values),high=Math.max(0,...values),span=high-low||1;
  const left=52,right=width-16,top=18,bottom=156,position=(n:number)=>bottom-(n-low)/span*(bottom-top),index=Math.min(selected??Math.max(0,days.length-1),days.length-1);
  const active=values.some(v=>v!==0),tick=Math.max(1,Math.ceil(days.length/5));
  return <Panel title={title}>{active?<View onLayout={e=>setWidth(Math.max(240,e.nativeEvent.layout.width))}>
    <Svg width="100%" height={185} viewBox={`0 0 ${width} 185`} accessibilityLabel={title}>
      {[low,(low+high)/2,high].map((n,i)=><Line key={i} x1={left} x2={right} y1={position(n)} y2={position(n)} stroke={colors.border}/>)}
      {[low,high].map((n,i)=><SvgText key={i} x={left-6} y={position(n)+4} fontSize={10} fill={colors.muted} textAnchor="end">{compact(n)}</SvgText>)}
      {lines.map(line=><Polyline key={line.label} points={line.values.map((v,i)=>`${left+(right-left)*(i+.5)/Math.max(1,days.length)},${position(v)}`).join(' ')} stroke={line.color} strokeWidth={2.5} fill="none"/>)}
      {days.length===1&&lines.map(line=><Circle key={line.label} cx={left+(right-left)/2} cy={position(line.values[0]??0)} r={4} fill={line.color}/>)}
    </Svg><View style={f.between}>{days.map((d,i)=>i%tick===0||i===days.length-1?<Pressable key={d} accessibilityRole="button" accessibilityLabel={`Xem ${title} ngày ${d}`} onPress={()=>setSelected(i)} style={f.date}><Text style={f.caption}>{d.slice(8)}/{d.slice(5,7)}</Text></Pressable>:null)}</View>
    {days[index]&&<Text style={f.caption}>{days[index]} · {lines.map(l=>`${l.label}: ${money(l.values[index]??0)}`).join(' · ')}</Text>}
  </View>:<Text style={f.caption}>Chưa có phát sinh trong kỳ đã chọn.</Text>}
    <View style={f.legend}>{lines.map(l=><View key={l.label} style={f.legendItem}><View style={[f.swatch,{backgroundColor:l.color}]}/><Text style={f.caption}>{l.label}</Text></View>)}</View>
  </Panel>;
}
export function FinanceAnalytics({data}:{data:FinanceInsights}){
  const o=data.overview,p=o.period,total=p.customerPaid;
  const costItems=[{label:'Voucher sàn',value:data.performance.voucherCost,color:colors.primary},{label:'Vận chuyển sàn chịu',value:data.performance.shippingCost,color:'#C49040'},{label:'Hoa hồng Affiliate',value:data.performance.affiliateCost,color:'#657A99'}];
  const costScale=costItems.reduce((sum,item)=>sum+Math.abs(item.value),0);
  return <View style={f.grid}>
    <View style={f.chart}><Series title="Tiền thực thu và thực chi" days={o.daily.map(d=>d.date)} lines={[{label:'Thực thu',color:'#357557',values:o.daily.map(d=>d.cashReceived)},{label:'Thực chi',color:colors.primary,values:o.daily.map(d=>d.cashOutgoing??0)}]}/></View>
    <View style={f.chart}><Series title="Doanh thu và chi phí sàn" days={data.daily.map(d=>d.date)} lines={[{label:'Doanh thu',color:'#357557',values:data.daily.map(d=>d.revenue)},{label:'Chi phí',color:colors.primary,values:data.daily.map(d=>d.cost)}]}/></View>
    <View style={f.chart}><Panel title="Thanh toán online và COD">
      <Text style={f.caption}>Chỉ gồm tiền khách đã thanh toán có căn cứ; không phải cơ cấu số dư ngân hàng.</Text>
      {[{label:'Online',value:p.onlinePaid,color:colors.primary},{label:'COD đã thu hộ',value:p.codCollected,color:'#9AA6BA'}].map(item=><View key={item.label} style={f.share}><View style={f.between}><Text style={f.body}>{item.label}</Text><Text style={f.amount}>{money(item.value)}</Text></View><View style={f.track}><View style={{height:7,width:`${total>0?item.value/total*100:0}%`,backgroundColor:item.color,borderRadius:3}}/></View></View>)}
      {total===0&&<Text style={f.caption}>Chưa có thanh toán trong kỳ.</Text>}
    </Panel></View>
    <View style={f.chart}><Series title="COD GHN còn phải chuyển" days={data.daily.map(d=>d.date)} lines={[{label:'COD chưa nhận cuối ngày',color:colors.primary,values:data.daily.map(d=>d.codOutstanding)}]}/></View>
    <View style={f.chart}><Panel title="Cơ cấu chi phí đã ghi nhận">
      {costItems.map(item=><View key={item.label} style={f.share}><View style={f.between}><Text style={f.body}>{item.label}</Text><Text style={f.amount}>{money(item.value)}</Text></View><View style={f.track}><View style={{height:7,width:`${costScale?Math.abs(item.value)/costScale*100:0}%`,backgroundColor:item.color,borderRadius:3}}/></View></View>)}
      <Text style={f.caption}>{costScale?'Giá trị sau hoàn nhập; số âm là chi phí được thu hồi. Độ dài thanh so theo giá trị tuyệt đối.':'Chưa có chi phí được ghi nhận trong kỳ.'}</Text>
    </Panel></View>
  </View>;
}
export function FinanceSkeleton(){return <View accessibilityLabel="Đang tải dữ liệu tài chính" accessibilityLiveRegion="polite" style={f.grid}>{[1,2,3,4].map(i=><View key={i} style={f.skeleton}><View style={f.skeletonLine}/><View style={[f.skeletonLine,{height:27,width:'65%'}]}/></View>)}</View>;}
export const f=StyleSheet.create({
  grid:{flexDirection:'row',flexWrap:'wrap',gap:16,minWidth:0},metric:{flexGrow:1,flexBasis:210,minWidth:0,padding:16,borderWidth:1,borderColor:colors.border,borderRadius:8,gap:8,backgroundColor:colors.surface},
  between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8},label:{fontSize:12,lineHeight:19,color:colors.muted,flex:1,minWidth:0},value:{fontSize:23,lineHeight:33,fontWeight:'700',fontVariant:['tabular-nums'],color:colors.text},
  caption:{fontSize:12,lineHeight:19,color:colors.muted},body:{fontSize:14,lineHeight:22,color:colors.text},amount:{fontSize:14,lineHeight:22,fontWeight:'600',fontVariant:['tabular-nums'],color:colors.text},info:{padding:5},flex:{flex:1,minWidth:0},
  alert:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12,paddingLeft:12,borderLeftWidth:3,borderBottomWidth:1,borderBottomColor:colors.border},coverage:{padding:14,borderRadius:8,borderWidth:1,borderColor:colors.border,gap:10},
  chart:{flexGrow:1,flexBasis:460,minWidth:0},legend:{flexDirection:'row',flexWrap:'wrap',gap:14},legendItem:{flexDirection:'row',alignItems:'center',gap:7},swatch:{height:8,width:16,borderRadius:2},date:{minHeight:34,justifyContent:'center'},share:{gap:9},track:{height:7,borderRadius:3,backgroundColor:colors.border},skeleton:{flexGrow:1,flexBasis:200,padding:20,gap:16,borderRadius:8,backgroundColor:colors.surface},skeletonLine:{height:12,width:'45%',backgroundColor:'#EAEAF0',borderRadius:4},
});
