import { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { financeLabels, financeQuery, parseMoneyInput, readFinancePage } from '../../features/finance';
import { useFinance } from '../../features/useFinance';
import { type DateRange } from '../../features/dashboard';
import { api } from '../../services/api';
import { StoreDialog, StoreSelect } from '../stores/StoreControls';
import { Action, RequestState, s } from './FinanceUI';

type Kind='CHARGE'|'CLAIM';
export function FinanceOperation({kind,range,onClose,onSaved}:{kind:Kind;range:DateRange;onClose:()=>void;onSaved:()=>void}){
  const [search,setSearch]=useState(''),[pickerPage,setPickerPage]=useState(1);
  const query=financeQuery(range,pickerPage,search);
  const shipmentState=useFinance(`/admin/marketplace-finance/records/SHIPMENTS?${query}`,readFinancePage);
  const [reference,setReference]=useState(''),[amount,setAmount]=useState('');
  const [reason,setReason]=useState(''),[shipmentId,setShipmentId]=useState('');
  const [feeKind,setFeeKind]=useState('SURCHARGE'),[payer,setPayer]=useState('');
  const [error,setError]=useState(''),[saving,setSaving]=useState(false);const pending=useRef(false);
  const effectiveShipmentId=shipmentId;
  const titles={CLAIM:'Mở hồ sơ bồi thường vận chuyển',CHARGE:'Ghi nhận phí bổ sung'};
  const field=(label:string,value:string,change:(s:string)=>void,numeric=false)=><View style={s.field}><Text style={s.body}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={change} editable={!saving} maxLength={label==='Nội dung'?2000:150} keyboardType={numeric?'decimal-pad':'default'} style={s.input}/></View>;
  const save=async()=>{
    if(pending.current)return;setError('');let path='',body:unknown;
    try{
      if(reason.trim().length<5)throw new Error('Nhập nội dung, ít nhất 5 ký tự.');
      if(!reference.trim())throw new Error('Nhập mã chứng từ hoặc tham chiếu.');
      if(kind==='CLAIM'){
        if(!effectiveShipmentId)throw new Error('Chọn vận đơn cần yêu cầu bồi thường.');
        body={shipmentId:effectiveShipmentId,reference:reference.trim(),amount:parseMoneyInput(amount),reason:reason.trim()};path='/carrier-claims';
      }else if(kind==='CHARGE'){
        if(!effectiveShipmentId)throw new Error('Chọn vận đơn liên quan.');
        if(!payer)throw new Error('Chọn bên chịu phí theo trách nhiệm thực tế.');
        body={shipmentId:effectiveShipmentId,kind:feeKind,payer,estimatedAmount:parseMoneyInput(amount),actualAmount:parseMoneyInput(amount),reference:reference.trim(),reason:reason.trim()};path='/shipping-charges';
      }
      pending.current=true;setSaving(true);await api.request('/admin/marketplace-finance'+path,'POST',body);onSaved();
    }catch(e){setError(e instanceof Error?e.message:'Chưa ghi nhận được giao dịch.');}finally{pending.current=false;setSaving(false);}
  };
  const records=shipmentState;
  return <StoreDialog visible title={titles[kind]} onClose={()=>{if(!saving)onClose();}}><View style={{gap:16,paddingBottom:8}}>
    <Text style={s.muted}>{kind==='CLAIM'?'Hồ sơ yêu cầu chưa phải tiền thực nhận. Chỉ ghi nhận tiền bồi thường sau khi đã duyệt và có chứng từ nhận tiền.':'Phí được ghi nhận ngay theo số tiền nhập. Khoản đã trả GHN được ghi riêng tại thanh toán phí.'}</Text>
    {(kind==='CHARGE'||kind==='CLAIM')&&<><TextInput accessibilityLabel="Tìm vận đơn" value={search} onChangeText={v=>{setSearch(v);setPickerPage(1);}} placeholder="Tìm mã vận đơn, đơn hàng hoặc shop…" style={s.input}/><RequestState loading={records.loading} error={records.error} onRetry={()=>setSearch(v=>v+' ')}/></>}
    {(kind==='CHARGE'||kind==='CLAIM')&&<StoreSelect label="Vận đơn" value={effectiveShipmentId} options={[{key:'',label:'Chọn vận đơn'},...(shipmentState.data?.items??[]).map(r=>({key:r.id,label:`${r.code||r.reference} · ${r.storeName}`}))]} onChange={setShipmentId}/>}
    {records.data&&records.data.totalItems>records.data.pageSize&&<View style={s.row}><Action title="Lựa chọn trước" disabled={pickerPage<=1} onPress={()=>setPickerPage(p=>p-1)}/><Text style={s.small}>Trang {pickerPage}</Text><Action title="Lựa chọn sau" disabled={pickerPage*records.data.pageSize>=records.data.totalItems} onPress={()=>setPickerPage(p=>p+1)}/></View>}
    {kind==='CHARGE'&&<><StoreSelect label="Loại phí" value={feeKind} options={['RETURN_TO_SENDER','CUSTOMER_RETURN','REDELIVERY','COD','TRANSFER','SURCHARGE'].map(key=>({key,label:financeLabels[key]}))} onChange={setFeeKind}/><StoreSelect label="Bên chịu phí" value={payer} options={[{key:'',label:'Chọn bên chịu phí'},{key:'PLATFORM',label:'Sàn'},{key:'SHOP',label:'Shop'},{key:'CUSTOMER',label:'Khách hàng'},{key:'CARRIER',label:'Đơn vị vận chuyển'},{key:'UNASSIGNED',label:'Chờ xác định trách nhiệm'}]} onChange={setPayer}/></>}
    <View style={[s.row,{alignItems:'flex-start'}]}>{field('Mã chứng từ / tham chiếu',reference,setReference)}{field(kind==='CLAIM'?'Số tiền yêu cầu bồi thường':'Số tiền phí',amount,setAmount,true)}</View>
    {field('Nội dung',reason,setReason)}{!!error&&<Text role="alert" style={s.error}>{error}</Text>}<View style={[s.row,{justifyContent:'flex-end'}]}><Action title="Hủy" disabled={saving} onPress={onClose}/><Action title={saving?'Đang ghi nhận…':kind==='CHARGE'?'Ghi nhận phí':'Tạo hồ sơ'} primary disabled={saving} onPress={()=>void save()}/></View>
  </View></StoreDialog>;
}
