import { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { financeLabels, financeQuery, parseMoneyInput, readFinancePage, type FinanceRecord } from '../../features/finance';
import { useFinance } from '../../features/useFinance';
import { vietnamToday, type DateRange } from '../../features/dashboard';
import { api } from '../../services/api';
import { StoreDialog, StoreSelect } from '../stores/StoreControls';
import { Action, RequestState, s } from './FinanceUI';
import { FinancialReceiptFields,bankTime,bankTimeNow } from './FinancialReceiptFields';
import { type FinancialProof } from '../../features/finance-banking';

type Kind='CHARGE'|'RECEIPT'|'CHARGE_PAYMENT'|'CLAIM';
export function FinanceOperation({kind,range,record,onClose,onSaved}:{kind:Kind;range:DateRange;record?:FinanceRecord;onClose:()=>void;onSaved:()=>void}){
  const [search,setSearch]=useState(''),[pickerPage,setPickerPage]=useState(1);
  const query=financeQuery(range,pickerPage,search);
  const shipmentState=useFinance(kind==='CHARGE'||kind==='CLAIM'?`/admin/marketplace-finance/records/SHIPMENTS?${query}`:null,readFinancePage);
  const paymentState=useFinance(kind==='RECEIPT'?`/admin/marketplace-finance/records/PAYMENTS?${query}`:null,readFinancePage);
  const [at,setAt]=useState(bankTimeNow),[proof,setProof]=useState<FinancialProof|null>(null),[verified,setVerified]=useState(false);
  const [reference,setReference]=useState(record?.reference??''),[amount,setAmount]=useState(''),[date,setDate]=useState(vietnamToday);
  const [reason,setReason]=useState(''),[shipmentId,setShipmentId]=useState(''),[paymentId,setPaymentId]=useState('');
  const [feeKind,setFeeKind]=useState(record?.type??'OUTBOUND'),[payer,setPayer]=useState(record?.reason.split(':')[0]??'PLATFORM'),[estimate,setEstimate]=useState(record?String(record.secondaryAmount):'0');
  const [error,setError]=useState(''),[saving,setSaving]=useState(false);const pending=useRef(false);
  const effectiveShipmentId=shipmentId||shipmentState.data?.items.find(r=>r.code===record?.code&&r.orderId===record?.orderId)?.id||'';
  const titles={CLAIM:'Mở hồ sơ bồi thường vận chuyển',CHARGE:'Ghi nhận phí vận chuyển',RECEIPT:'Ghi nhận tiền online thực nhận',CHARGE_PAYMENT:'Xác nhận chi phí vận chuyển'};
  const field=(label:string,value:string,change:(s:string)=>void,numeric=false)=><View style={s.field}><Text style={s.body}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={change} editable={!saving} maxLength={label==='Nội dung xác nhận'?2000:150} keyboardType={numeric?'decimal-pad':'default'} style={s.input}/></View>;
  const save=async()=>{
    if(pending.current)return;setError('');let path='',body:unknown;
    try{
      if(reason.trim().length<5)throw new Error('Nhập nội dung xác nhận, ít nhất 5 ký tự.');
      if(!reference.trim())throw new Error('Nhập mã chứng từ hoặc tham chiếu.');
      const occurredAt=`${date}T00:00:00+07:00`;if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(occurredAt)))throw new Error('Ngày chứng từ cần có dạng YYYY-MM-DD.');
      if(kind==='CLAIM'){
        if(!effectiveShipmentId)throw new Error('Chọn vận đơn cần yêu cầu bồi thường.');
        body={shipmentId:effectiveShipmentId,reference:reference.trim(),amount:parseMoneyInput(amount),reason:reason.trim()};path='/carrier-claims';
      }else if(kind==='CHARGE'){
        if(!effectiveShipmentId)throw new Error('Chọn vận đơn liên quan.');
        body={shipmentId:effectiveShipmentId,kind:feeKind,payer,estimatedAmount:parseMoneyInput(estimate),actualAmount:amount.trim()?parseMoneyInput(amount):null,reference:reference.trim(),reason:reason.trim()};path='/shipping-charges';
      }else if(kind==='RECEIPT'){
        if(!proof||!verified)throw new Error('Cần ảnh chứng từ và xác nhận đã kiểm tra tiền vào ngân hàng.');
        if(!paymentId)throw new Error('Chọn thanh toán online cần đối chiếu.');
        body={paymentId,amount:parseMoneyInput(amount),reference:reference.trim(),receivedAt:bankTime(at),reason:reason.trim(),evidence:proof,bankResultVerified:verified};path='/receipts';
      }else{body={amount:parseMoneyInput(amount),reference:reference.trim(),reason:reason.trim()};path=`/shipping-charges/${record!.id}/payment`;}
      pending.current=true;setSaving(true);await api.request('/admin/marketplace-finance'+path,'POST',body);onSaved();
    }catch(e){setError(e instanceof Error?e.message:'Chưa ghi nhận được giao dịch.');}finally{pending.current=false;setSaving(false);}
  };
  const records=kind==='RECEIPT'?paymentState:shipmentState;
  return <StoreDialog visible title={titles[kind]} onClose={()=>{if(!saving)onClose();}}><View style={{gap:16,paddingBottom:8}}>
    <Text style={s.muted}>{kind==='CLAIM'?'Hồ sơ yêu cầu chưa phải tiền thực nhận. Chỉ ghi nhận tiền bồi thường sau khi đã duyệt và có chứng từ nhận tiền.':'Chỉ xác nhận theo chứng từ thực tế. Phiên chênh lệch chưa làm tăng số dư shop.'}</Text>
    {(kind==='CHARGE'||kind==='CLAIM'||kind==='RECEIPT')&&<><TextInput accessibilityLabel="Tìm vận đơn hoặc thanh toán" value={search} onChangeText={v=>{setSearch(v);setPickerPage(1);}} placeholder="Tìm mã vận đơn, đơn hàng hoặc shop…" style={s.input}/><RequestState loading={records.loading} error={records.error} onRetry={()=>setSearch(v=>v+' ')}/></>}
    {(kind==='CHARGE'||kind==='CLAIM')&&<StoreSelect label="Vận đơn" value={effectiveShipmentId} options={[{key:'',label:'Chọn vận đơn'},...(shipmentState.data?.items??[]).map(r=>({key:r.id,label:`${r.code||r.reference} · ${r.storeName}`}))]} onChange={setShipmentId}/>}
    {kind==='RECEIPT'&&<StoreSelect label="Thanh toán" value={paymentId} options={[{key:'',label:'Chọn giao dịch online'},...(paymentState.data?.items??[]).filter(r=>r.type!=='COD').map(r=>({key:r.id,label:`${r.code} · ${r.storeName}`}))]} onChange={setPaymentId}/>}
    {records.data&&records.data.totalItems>records.data.pageSize&&<View style={s.row}><Action title="Lựa chọn trước" disabled={pickerPage<=1} onPress={()=>setPickerPage(p=>p-1)}/><Text style={s.small}>Trang {pickerPage}</Text><Action title="Lựa chọn sau" disabled={pickerPage*records.data.pageSize>=records.data.totalItems} onPress={()=>setPickerPage(p=>p+1)}/></View>}
    {kind==='CHARGE'&&<><StoreSelect label="Loại phí" value={feeKind} options={['OUTBOUND','RETURN_TO_SENDER','CUSTOMER_RETURN','REDELIVERY','COD','TRANSFER','SURCHARGE'].map(key=>({key,label:financeLabels[key]}))} onChange={setFeeKind}/><StoreSelect label="Bên chịu phí" value={payer} options={[{key:'PLATFORM',label:'Sàn'},{key:'SHOP',label:'Shop'},{key:'CUSTOMER',label:'Khách hàng'},{key:'CARRIER',label:'Đơn vị vận chuyển'},{key:'UNASSIGNED',label:'Chờ xác định trách nhiệm'}]} onChange={setPayer}/>{field('Phí dự kiến',estimate,setEstimate,true)}</>}
    <View style={[s.row,{alignItems:'flex-start'}]}>{field('Mã chứng từ / tham chiếu',reference,setReference)}{field(kind==='CLAIM'?'Số tiền yêu cầu bồi thường':kind==='CHARGE'?'Phí thực tế (để trống nếu chưa xác nhận)':'Số tiền thực tế',amount,setAmount,true)}{kind!=='CLAIM'&&kind!=='RECEIPT'&&field('Ngày chứng từ (YYYY-MM-DD)',date,setDate)}</View>
    {kind==='RECEIPT'&&<FinancialReceiptFields at={at} onAt={setAt} proof={proof} onProof={setProof} verified={verified} onVerified={()=>setVerified(v=>!v)} onError={setError} disabled={saving}/>}
    {field('Nội dung xác nhận',reason,setReason)}{!!error&&<Text role="alert" style={s.error}>{error}</Text>}<View style={[s.row,{justifyContent:'flex-end'}]}><Action title="Hủy" disabled={saving} onPress={onClose}/><Action title={saving?'Đang ghi nhận…':'Xác nhận ghi nhận'} primary disabled={saving} onPress={()=>void save()}/></View>
  </View></StoreDialog>;
}
