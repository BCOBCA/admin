import { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { financeQuery, readFinancePage } from '../../features/finance';
import { type DateRange } from '../../features/dashboard';
import { useFinance } from '../../features/useFinance';
import { api } from '../../services/api';
import { StoreDialog, StoreSelect } from '../stores/StoreControls';
import { Action, RequestState, s } from './FinanceUI';

export function FinanceException({range,onClose,onSaved}:{range:DateRange;onClose:()=>void;onSaved:()=>void}){
  const [search,setSearch]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(1),[orderId,setOrderId]=useState(''),[mode,setMode]=useState('RETURN_REFUND'),[reason,setReason]=useState(''),[evidence,setEvidence]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const key=useRef(''),lock=useRef(false);
  const orders=useFinance(`/admin/marketplace-finance/records/PAYMENTS?${financeQuery(range,page,query)}`,readFinancePage,0);
  const save=async()=>{
    if(lock.current)return;setError('');
    try{
      if(!orderId||reason.trim().length<5)throw new Error('Chọn đơn và nêu căn cứ xử lý ngoại lệ, ít nhất 5 ký tự.');
      const urls=evidence.split(/\s+/).filter(Boolean);if(urls.length>8||urls.some(u=>!/^https?:\/\//.test(u)))throw new Error('Tối đa 8 liên kết minh chứng hợp lệ.');
      key.current||=`admin-exception-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      lock.current=true;setBusy(true);
      await api.request(`/admin/marketplace-finance/orders/${orderId}/exception-refund`,'POST',{reason:reason.trim(),mode,items:[],evidence:urls},key.current);onSaved();
    }catch(e){setError(e instanceof Error?e.message:'Chưa tạo được yêu cầu.');}finally{lock.current=false;setBusy(false);}
  };
  return <StoreDialog visible title="Yêu cầu trả hàng ngoại lệ" onClose={()=>{if(!busy)onClose();}}><View style={{gap:14}}><Text style={s.body}>Dành cho trường hợp admin đã xác minh cần xử lý sau hạn. Tạo yêu cầu cho toàn bộ số lượng còn lại; tiền shop đã quyết toán sẽ được tạm giữ. Thao tác này chưa hoàn tiền cho khách.</Text><TextInput accessibilityLabel="Tìm đơn xử lý ngoại lệ" value={search} onChangeText={setSearch} placeholder="Mã đơn hoặc tham chiếu thanh toán" style={s.input}/><Action title="Tìm đơn" onPress={()=>{setQuery(search);setPage(1);}}/><RequestState loading={orders.loading} error={orders.error} onRetry={()=>setQuery(search)}/>{orders.data&&<><StoreSelect label="Đơn hàng trong kỳ đã chọn" value={orderId} options={[{key:'',label:'Chọn đơn'},...orders.data.items.filter(r=>r.orderId).map(r=>({key:r.orderId!,label:`${r.code} · ${r.storeName||r.reference}`}))]} onChange={setOrderId}/><View style={s.row}><Action title="Trang trước" disabled={page<=1} onPress={()=>setPage(p=>p-1)}/><Action title="Trang sau" disabled={page*10>=orders.data.totalItems} onPress={()=>setPage(p=>p+1)}/></View></>}<StoreSelect label="Phương án" value={mode} options={[{key:'RETURN_REFUND',label:'Trả hàng và hoàn tiền'},{key:'REFUND_ONLY',label:'Chỉ hoàn tiền'}]} onChange={setMode}/><TextInput accessibilityLabel="Căn cứ xử lý ngoại lệ" value={reason} onChangeText={setReason} multiline maxLength={2000} placeholder="Kết quả xác minh và lý do xử lý sau hạn" style={[s.input,{minHeight:90}]}/><TextInput accessibilityLabel="Minh chứng ngoại lệ" value={evidence} onChangeText={setEvidence} multiline placeholder="Liên kết minh chứng, mỗi liên kết một dòng" style={s.input}/>{!!error&&<Text role="alert" style={s.error}>{error}</Text>}<Action title={busy?'Đang tạo…':'Tạo yêu cầu và tạm giữ tiền'} primary disabled={busy} onPress={()=>void save()}/></View></StoreDialog>;
}
