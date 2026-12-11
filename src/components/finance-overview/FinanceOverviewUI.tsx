import type { ComponentType, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Info } from 'lucide-react-native';
import { money } from '../../features/dashboard';
import { paymentChange } from '../../features/finance-overview';
import { colors } from '../../theme';

export type FinanceIcon=ComponentType<{size?:number;color?:string;strokeWidth?:number}>;
export function FinanceLoadingSkeleton(){
  return <View accessibilityLabel="Đang tải tổng quan tài chính" style={{gap:12,width:'100%'}}>
    <Text style={v.muted}>Đang tải dữ liệu tài chính…</Text>
    <View style={[v.card,{minHeight:120}]}><View style={{height:14,width:150,backgroundColor:'#ECEEF3',borderRadius:4}}/><View style={{flexDirection:'row',gap:12}}>{[0,1,2].map(n=><View key={n} style={{height:55,flex:1,backgroundColor:'#F3F4F8',borderRadius:8}}/>)}</View></View>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>{[0,1,2].map(n=><View key={n} style={[v.card,{flexGrow:1,flexBasis:220,minHeight:190}]}><View style={{height:14,width:'65%',backgroundColor:'#ECEEF3',borderRadius:4}}/>{[0,1,2].map(row=><View key={row} style={{height:22,backgroundColor:'#F3F4F8',borderRadius:5}}/>)}</View>)}</View>
  </View>;
}
export const green='#129A55',red='#ED3346';
export function FinanceCard({title,Icon,help,onHelp,onPress,children,style}:{title:string;Icon?:FinanceIcon;help?:string;onHelp:(message:string)=>void;onPress?:()=>void;children:ReactNode;style?:object}){
  return <View style={[v.card,style]}><View style={v.between}>
    <View style={[v.row,{flex:1}]}>{Icon&&<Icon size={19} color={red}/>}<Text role="heading" aria-level={2} style={v.title}>{title}</Text>{help&&<Pressable accessibilityRole="button" accessibilityLabel={`Giải thích ${title}`} onPress={()=>onHelp(help)} style={v.info}><Info size={14} color={colors.muted}/></Pressable>}</View>
    {onPress&&<Pressable accessibilityRole="button" accessibilityLabel={`Xem ${title}`} onPress={onPress} style={v.info}><ChevronRight size={18} color={colors.text}/></Pressable>}
  </View>{children}</View>;
}
export function PaymentMetric({label,value,previous,Icon,color,background,onPress}:{label:string;value:number;previous?:number;Icon:FinanceIcon;color:string;background:string;onPress:()=>void}){
  const change=previous===undefined?undefined:paymentChange(value,previous);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${money(value)}. Xem chi tiết`} onPress={onPress} style={({pressed})=>[v.payment,{opacity:pressed?.7:1}]}>
    <View style={[v.iconBox,{backgroundColor:background}]}><Icon size={21} color={color} strokeWidth={1.6}/></View>
    <View style={{flex:1,gap:5}}><Text style={v.label}>{label}</Text><View style={v.between}><Text style={v.paymentValue}>{money(value)}</Text>{typeof change==='number'&&<Text accessibilityLabel={`So với kỳ trước ${change.toFixed(1)} phần trăm`} style={[v.change,{color:change<0?red:green,backgroundColor:change<0?'#FFF0F2':'#EDFAF2'}]}>{`${change<0?'↓':change===0?'':'↑'} ${Math.abs(change).toLocaleString('vi-VN',{maximumFractionDigits:1})}%`}</Text>}</View></View>
  </Pressable>;
}
export function ValueRow({label,value,onPress,help,onHelp}:{label:string;value:number|null;onPress?:()=>void;help?:string;onHelp:(message:string)=>void}){
  return <View style={v.balanceRow}><View style={[v.row,{flex:1}]}><Text style={[v.label,{flexShrink:1}]}>{label}</Text>{help&&<Pressable accessibilityRole="button" accessibilityLabel={`Giải thích ${label}`} onPress={()=>onHelp(help)} style={v.info}><Info size={13} color={colors.muted}/></Pressable>}</View>
    {onPress?<Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value===null?'Chưa có dữ liệu':money(value)}. Xem chi tiết`} onPress={onPress}><Text style={[v.amount,value===null&&v.muted]}>{value===null?'Chưa có dữ liệu':money(value)}</Text></Pressable>:<Text style={[v.amount,value===null&&v.muted]}>{value===null?'Chưa có dữ liệu':money(value)}</Text>}
  </View>;
}
export function MiniMetric({label,value,Icon,color=colors.text,onPress}:{label:string;value:number;Icon:FinanceIcon;color?:string;onPress?:()=>void}){
  const content=<><Icon size={18} color={color===colors.text?'#747887':color} strokeWidth={1.7}/><View style={{flex:1,gap:4}}><Text style={v.tinyLabel}>{label}</Text><Text style={[v.amount,{textAlign:'left',color}]}>{money(value)}</Text></View></>;
  return onPress?<Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${money(value)}. Xem chi tiết`} onPress={onPress} style={v.mini}>{content}</Pressable>:<View style={v.mini}>{content}</View>;
}
export const v=StyleSheet.create({
  card:{backgroundColor:'#FFF',borderRadius:13,borderWidth:1,borderColor:'#EBEDF3',padding:12,gap:10,minWidth:0},
  title:{fontSize:14,lineHeight:20,fontWeight:'700',color:'#20222A',flexShrink:1},row:{flexDirection:'row',alignItems:'center',gap:9},between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:9},
  info:{minWidth:28,minHeight:28,alignItems:'center',justifyContent:'center'},label:{fontSize:12,lineHeight:19,color:'#393D48'},muted:{fontSize:11,lineHeight:18,color:'#858A99'},tinyLabel:{fontSize:11,lineHeight:18,color:'#454A56'},amount:{fontSize:14,lineHeight:21,fontWeight:'700',color:'#171B24',fontVariant:['tabular-nums'],textAlign:'right'},
  payment:{flexGrow:1,flexBasis:240,minWidth:0,flexDirection:'row',alignItems:'center',gap:10,paddingVertical:2,paddingHorizontal:4},iconBox:{width:38,height:38,borderRadius:12,alignItems:'center',justifyContent:'center'},paymentValue:{fontSize:23,lineHeight:30,fontWeight:'700',color:'#151821',fontVariant:['tabular-nums'],letterSpacing:-.4},change:{fontSize:10,lineHeight:17,fontWeight:'600',paddingHorizontal:6,borderRadius:5,overflow:'hidden'},
  balanceRow:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:8,paddingVertical:6,borderBottomWidth:1,borderBottomColor:'#F0F1F5'},mini:{flexGrow:1,flexBasis:125,minWidth:0,flexDirection:'row',alignItems:'center',gap:8,paddingVertical:4},
});
