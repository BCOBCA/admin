import { useState } from 'react';
import { Text,View } from 'react-native';
import { financeLabels,financeQuery,readFinancePage,type FinanceRecord } from '../../features/finance';
import { money,type DateRange } from '../../features/dashboard';
import { useFinance } from '../../features/useFinance';
import { Action,Badge,Panel,RequestState,s,time } from './FinanceUI';

export function FinanceStoreHistory({storeId,range,revision}:{storeId:string;range:DateRange;revision:number}){
  const [kind,setKind]=useState('TRANSACTIONS'),[page,setPage]=useState(1);
  const state=useFinance(`/admin/marketplace-finance/records/${kind}?${financeQuery(range,page,'','ALL',storeId)}`,readFinancePage,revision),data=state.data;
  return <Panel title="Lịch sử cửa hàng" action={<View style={s.row}>{[['TRANSACTIONS','Biến động ví'],['SETTLEMENTS','Quyết toán'],['WITHDRAWALS','Rút tiền'],['CHARGES','Phí và khấu trừ']].map(([key,label])=><Action key={key} title={label} primary={kind===key} onPress={()=>{setKind(key);setPage(1);}}/>)}</View>}>
    <Text style={s.small}>Các phát sinh trong kỳ đã chọn. Bút toán giữ và cộng số dư là biến động nội bộ; không cộng vào thu chi ngân hàng.</Text>
    <RequestState loading={state.loading} error={state.error} onRetry={()=>setPage(1)}/>
    {data&&!data.items.length&&<Text style={s.muted}>Chưa có phát sinh trong kỳ.</Text>}
    {data?.items.map((r:FinanceRecord)=><View key={r.id} style={{gap:5,paddingVertical:10,borderBottomWidth:1,borderColor:'#F0EDF3'}}><View style={s.between}><Text style={s.body}>{financeLabels[r.type]??r.type} · {money(r.amount)}</Text><Badge status={r.status}/></View><Text selectable style={s.small}>{time(r.createdAt)} · {r.code||r.reference}</Text><Text selectable style={s.body}>{r.reason}</Text></View>)}
    {data&&<View style={s.between}><Text style={s.small}>{data.totalItems} phát sinh · Trang {page}</Text><View style={s.row}><Action title="Trước" disabled={page<=1} onPress={()=>setPage(p=>p-1)}/><Action title="Sau" disabled={page*data.pageSize>=data.totalItems} onPress={()=>setPage(p=>p+1)}/></View></View>}
  </Panel>;
}
