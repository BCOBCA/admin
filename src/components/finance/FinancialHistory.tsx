import { useState } from 'react';
import { Text,View } from 'react-native';
import { bankingLabels,readFinancialEvents } from '../../features/finance-banking';
import { useFinance } from '../../features/useFinance';
import { RequestState,s,time } from './FinanceUI';

export function FinancialHistory({path,revision}:{path:string;revision:number}){
  const [retry,setRetry]=useState(0),state=useFinance(path,readFinancialEvents,revision+retry);
  return <View style={{gap:8}}><RequestState loading={state.loading} error={state.error} onRetry={()=>setRetry(v=>v+1)}/>{state.data?.map(event=><View key={event.id} style={{gap:4,paddingVertical:9,borderTopWidth:1,borderTopColor:'#EEEFF3'}}>
    <Text style={s.body}>{bankingLabels[event.action]??event.action}</Text>{!!event.reason&&<Text style={s.body}>{event.reason}</Text>}<Text style={s.small}>{event.actorName} · {time(event.createdAt)}</Text>
  </View>)}{state.data?.length===0&&<Text style={s.small}>Chưa có thao tác được ghi nhận.</Text>}</View>;
}
