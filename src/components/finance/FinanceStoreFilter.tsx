import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { financeQuery, readFinancePage } from '../../features/finance';
import type { DateRange } from '../../features/dashboard';
import { useFinance } from '../../features/useFinance';
import { StoreDialog } from '../stores/StoreControls';
import { Action, RequestState, s } from './FinanceUI';

export function FinanceStoreFilter({range,value,onChange}:{range:DateRange;value:string;onChange:(id:string)=>void}){
  const [open,setOpen]=useState(false),[search,setSearch]=useState(''),[page,setPage]=useState(1),[label,setLabel]=useState('Toàn sàn'),[retry,setRetry]=useState(0);
  const state=useFinance(open?`/admin/marketplace-finance/records/STORES?${financeQuery(range,page,search)}`:null,readFinancePage,retry);
  const selected=useFinance(value?`/admin/marketplace-finance/records/STORES?${financeQuery(range,1,'','ALL',value)}`:null,readFinancePage,retry);
  const choose=(id:string,name:string)=>{setLabel(name);onChange(id);setOpen(false);};
  return <><Action title={`Cửa hàng: ${value?(selected.data?.items[0]?.storeName??(label==='Toàn sàn'?'Đang tải…':label)):'Toàn sàn'}`} onPress={()=>setOpen(true)}/><StoreDialog visible={open} title="Lọc theo cửa hàng" onClose={()=>setOpen(false)}><View style={{gap:14}}>
    <TextInput accessibilityLabel="Tìm cửa hàng tài chính" placeholder="Nhập tên cửa hàng…" value={search} onChangeText={v=>{setSearch(v);setPage(1);}} style={s.input}/><Action title="Toàn sàn" onPress={()=>choose('','Toàn sàn')}/>
    <RequestState loading={state.loading} error={state.error} onRetry={()=>setRetry(v=>v+1)}/>{state.data?.items.map(row=><Action key={row.id} title={row.storeName} onPress={()=>choose(row.id,row.storeName)}/>)}
    {state.data&&<View style={s.row}><Action title="Trước" disabled={page<=1} onPress={()=>setPage(p=>p-1)}/><Text style={s.body}>Trang {page}</Text><Action title="Sau" disabled={page*state.data.pageSize>=state.data.totalItems} onPress={()=>setPage(p=>p+1)}/></View>}
  </View></StoreDialog></>;
}
