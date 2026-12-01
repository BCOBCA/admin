import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { DateRangePicker } from '../components/dashboard/DateRangePicker';
import { StoreSelect } from '../components/stores/StoreControls';
import { CaseDetail } from '../components/complaints/CaseDetail';
import { CaseException } from '../components/complaints/CaseException';
import { CaseRecordsTable } from '../components/complaints/CaseRecordsTable';
import { Action, Panel, RequestState, s } from '../components/complaints/CaseUI';
import { dateRange, type Preset } from '../features/dashboard';
import { caseLabels, caseQuery, readCasePage, type CaseRecord } from '../features/complaints';
import { useCaseData } from '../features/useCaseData';
import { colors } from '../theme';

export default function ComplaintsScreen(){
  const [section,setSection]=useState<'COMPLAINTS'|'REFUNDS'>('COMPLAINTS'),[range,setRange]=useState(()=>dateRange('thisMonth')),[preset,setPreset]=useState<Preset>('thisMonth');
  const [page,setPage]=useState(1),[draft,setDraft]=useState(''),[search,setSearch]=useState(''),[status,setStatus]=useState('ALL'),[revision,setRevision]=useState(0),[exception,setException]=useState(false);
  const [selected,setSelected]=useState<{record:CaseRecord;section:'COMPLAINTS'|'REFUNDS'}|null>(null);
  const state=useCaseData(`/admin/marketplace-finance/records/${section}?${caseQuery(range,page,search,status)}`,readCasePage,revision);
  const refresh=()=>setRevision(v=>v+1);
  const switchSection=(next:'COMPLAINTS'|'REFUNDS')=>{setSection(next);setPage(1);setStatus('ALL');setSelected(null);};
  return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{padding:20,gap:16,paddingBottom:32}} keyboardShouldPersistTaps="handled">
    {selected?<CaseDetail record={selected.record} section={selected.section} revision={revision} onBack={()=>setSelected(null)} onSaved={refresh}/>:<>
      <View style={s.between}><Text role="heading" aria-level={1} style={{fontSize:23,lineHeight:30,fontWeight:'700',color:colors.text}}>Xử lý khiếu nại và trả hàng</Text><DateRangePicker maxDays={366} presets={['today','yesterday','thisWeek','thisMonth','quarter','year','custom']} range={range} preset={preset} onChange={(value,key)=>{setRange(value);setPreset(key);setPage(1);}}/></View>
      <Panel title={section==='COMPLAINTS'?'Khiếu nại':'Trả hàng / hoàn tiền'} action={<View style={s.row}><Action title="Khiếu nại" primary={section==='COMPLAINTS'} onPress={()=>switchSection('COMPLAINTS')}/><Action title="Trả hàng / hoàn tiền" primary={section==='REFUNDS'} onPress={()=>switchSection('REFUNDS')}/><Action title="Tạo yêu cầu ngoại lệ" onPress={()=>setException(true)}/></View>}>
        <View style={s.row}><TextInput accessibilityLabel="Tìm yêu cầu khiếu nại" value={draft} onChangeText={setDraft} onSubmitEditing={()=>{setSearch(draft);setPage(1);}} placeholder="Tìm mã đơn, cửa hàng hoặc tham chiếu…" style={[s.input,{flexGrow:1,minWidth:180}]}/><StoreSelect label="Trạng thái" value={status} options={[{key:'ALL',label:'Tất cả'},...['PENDING','OPEN','AWAITING_EVIDENCE','APPROVED','REJECTED','RESOLVED','COMPLETED'].map(key=>({key,label:caseLabels[key]??key}))]} onChange={value=>{setStatus(value);setPage(1);}}/><Action title="Lọc" primary onPress={()=>{setSearch(draft);setPage(1);}}/><Action title="Đặt lại" onPress={()=>{setDraft('');setSearch('');setStatus('ALL');setPage(1);}}/></View>
        <RequestState loading={state.loading} error={state.error} onRetry={refresh}/>{state.data&&!state.loading&&<CaseRecordsTable data={state.data} section={section} onSelect={record=>setSelected({record,section})} onPage={setPage}/>}
      </Panel>
    </>}
    {exception&&<CaseException range={range} onClose={()=>setException(false)} onSaved={()=>{setException(false);refresh();}}/>}
  </ScrollView>;
}
