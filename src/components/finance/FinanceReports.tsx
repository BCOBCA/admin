import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { financeReports, readFinancePage, type FinanceRecord } from '../../features/finance';
import { useFinance } from '../../features/useFinance';
import { downloadFinanceWorkbook } from '../../services/finance-export';
import { colors } from '../../theme';
import { Action, Panel, RequestState } from './FinanceUI';
import { FinanceRecordsTable } from './FinanceRecordsTable';
import { f, FinanceSkeleton } from './FinanceAnalytics';

export function FinanceReports({query,revision,onSelect}:{query:string;revision:number;onSelect:(row:FinanceRecord,section:string)=>void}){
  const [selected,setSelected]=useState<string>('SUMMARY'),[page,setPage]=useState(1),[exporting,setExporting]=useState(false),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  const q=new URLSearchParams(query);q.set('page',String(page));const current=financeReports.find(r=>r.key===selected)!;
  const state=useFinance(`/admin/marketplace-finance/reports/${selected}?${q}`,readFinancePage,revision+retry);
  const download=async()=>{if(exporting)return;setExporting(true);setError('');try{await downloadFinanceWorkbook(selected,q.toString());}catch(e){setError(e instanceof Error?e.message:'Không tải được Excel.');}finally{setExporting(false);}};
  return <View style={{gap:20}}><View style={f.grid}>{financeReports.map(report=><Pressable key={report.key} accessibilityRole="button" accessibilityState={{selected:selected===report.key}} onPress={()=>{setSelected(report.key);setPage(1);}} style={[f.metric,{flexBasis:260,borderColor:selected===report.key?colors.primary:colors.border}]}><Text style={f.body}>{report.label}</Text><Text style={f.caption}>{report.description}</Text></Pressable>)}</View>
    <Panel title={current.label} action={<Action title={exporting?'Đang tải…':'Xuất Excel'} disabled={exporting} onPress={()=>void download()}/>}>
      <Text style={f.caption}>Xuất toàn bộ dữ liệu đúng bộ lọc, không chỉ trang đang xem. Số dư bao gồm khoản chuyển tiếp; phát sinh tính trong kỳ.</Text>
      {!!error&&<Text role="alert" style={{color:'#C72B37'}}>{error}</Text>}{state.loading?<FinanceSkeleton/>:<RequestState loading={false} error={state.error} onRetry={()=>setRetry(v=>v+1)}/>}
      {state.data&&!state.loading&&<FinanceRecordsTable data={state.data} section={selected} onSelect={row=>onSelect(row,selected)} onPage={setPage}/>}
    </Panel>
  </View>;
}
