import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import { compact, money, niceCeiling } from '../../features/dashboard';
import { hasFinanceActivity, type FinanceOverview } from '../../features/finance';
import { colors } from '../../theme';
import { Panel, s } from './FinanceUI';

export function FinanceTrend({data}:{data:FinanceOverview}){
  const [selected,setSelected]=useState<number|null>(null);const daily=data.daily;
  const [width,setWidth]=useState(600);const max=niceCeiling(Math.max(0,...daily.flatMap(d=>[d.customerPaid,d.cashReceived,(d.cashOutgoing??d.shopPaid)])));
  const left=42,right=width-16,top=18,bottom=173,step=(right-left)/Math.max(1,daily.length),bar=Math.min(15,step*.32),tick=Math.max(1,Math.ceil(daily.length/(width<400?4:7)));
  const point=daily[Math.min(selected??daily.length-1,daily.length-1)];
  if(!hasFinanceActivity(daily))return <Panel title="Xu hướng thanh toán và thu chi"><Text style={s.muted}>Chưa phát sinh thanh toán hoặc thu chi trong kỳ đã chọn.</Text></Panel>;
  return <Panel title="Xu hướng thanh toán và thu chi"><View onLayout={e=>setWidth(Math.max(220,e.nativeEvent.layout.width))}>
    <Svg width="100%" height={205} viewBox={`0 0 ${width} 205`} aria-hidden>{[0,.25,.5,.75,1].map(f=><Line key={f} x1={left} x2={right} y1={bottom-f*(bottom-top)} y2={bottom-f*(bottom-top)} stroke="#F0EDF2"/>)}{[0,.5,1].map(f=><SvgText key={f} x={left-7} y={bottom-f*(bottom-top)+3} fontSize={9} fill="#88818E" textAnchor="end">{compact(max*f)}</SvgText>)}
      {daily.map((d,i)=>{const x=left+step*(i+.5);return <ViewlessBars key={d.date} x={x} bar={bar} bottom={bottom} top={top} max={max} paid={d.customerPaid} cash={d.cashReceived} outgoing={(d.cashOutgoing??d.shopPaid)}/>;})}
      {daily.map((d,i)=>i%tick===0||i===daily.length-1?<SvgText key={d.date} x={left+step*(i+.5)} y={195} fontSize={9} fill="#88818E" textAnchor="middle">{d.date.slice(8)}/{d.date.slice(5,7)}</SvgText>:null)}
    </Svg>
    <View style={[s.row,{justifyContent:'space-between'}]}>{daily.map((d,i)=>i%tick===0||i===daily.length-1?<Pressable key={d.date} accessibilityRole="button" accessibilityLabel={`Xem phát sinh ngày ${d.date}`} onPress={()=>setSelected(i)}><Text style={[s.small,selected===i&&{color:colors.primary,fontWeight:'700'}]}>{d.date.slice(8)}/{d.date.slice(5,7)}</Text></Pressable>:null)}</View>
  </View><View style={s.row}>{[['#ED2939','Khách thanh toán'],['#FFB8BD','Sàn thực nhận'],['#7AB7F7','Sàn thực chi']].map(([color,label])=><View key={label} style={s.row}><View style={{width:8,height:8,borderRadius:2,backgroundColor:color}}/><Text style={s.small}>{label}</Text></View>)}</View>{point&&<Text style={s.small}>{point.date} · Khách trả {money(point.customerPaid)} · Sàn nhận {money(point.cashReceived)} · Thực chi {money((point.cashOutgoing??point.shopPaid))}</Text>}</Panel>;
}
function ViewlessBars({x,bar,bottom,top,max,paid,cash,outgoing}:{x:number;bar:number;bottom:number;top:number;max:number;paid:number;cash:number;outgoing:number}){return <>{[[paid,'#ED2939',-1],[cash,'#FFB8BD',0],[outgoing,'#7AB7F7',1]].map(([value,color,offset])=>{const h=Number(value)/max*(bottom-top);return <Rect key={String(color)} x={x+Number(offset)*bar-bar/2} y={bottom-h} width={bar*.85} height={Math.max(0,h)} fill={String(color)} rx={1}/>;})}</>;}
export function FinanceAllocation({data}:{data:FinanceOverview}){
  const shop=Math.max(0,data.period.shopSettled),fee=Math.max(0,data.period.platformFee),total=shop+fee,circumference=2*Math.PI*54;
  return <Panel title="Cơ cấu doanh thu đã quyết toán"><View style={{alignItems:'center',paddingVertical:6}}><View style={{width:160,height:160}}><Svg width={160} height={160} viewBox="0 0 160 160" aria-hidden><Circle cx={80} cy={80} r={54} fill="none" stroke="#F1EDF2" strokeWidth={20}/>{total>0&&<><Circle cx={80} cy={80} r={54} fill="none" stroke="#F32336" strokeWidth={20} strokeDasharray={`${shop/total*circumference} ${circumference}`} transform="rotate(-90 80 80)"/><Circle cx={80} cy={80} r={54} fill="none" stroke="#FFB5BC" strokeWidth={20} strokeDasharray={`${fee/total*circumference} ${circumference}`} strokeDashoffset={-shop/total*circumference} transform="rotate(-90 80 80)"/></>}</Svg><View style={{position:'absolute',inset:0,alignItems:'center',justifyContent:'center',gap:5}}><Text style={{fontSize:19,fontWeight:'700',color:colors.text}}>{compact(total)}</Text><Text style={s.small}>Đã ghi nhận trong kỳ</Text></View></View></View><View style={s.between}><Text style={s.body}>Doanh thu shop</Text><Text style={[s.body,{fontWeight:'600'}]}>{money(shop)}</Text></View><View style={s.between}><Text style={s.body}>Phí sàn sau điều chỉnh</Text><Text style={[s.body,{fontWeight:'600'}]}>{money(data.period.platformFee)}</Text></View><Text style={s.small}>Quyết toán là ghi nhận nội bộ. Tiền chuyển ngân hàng cho shop được theo dõi riêng ở yêu cầu rút tiền.</Text></Panel>;
}
