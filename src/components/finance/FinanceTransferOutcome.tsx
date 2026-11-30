import { createElement,useRef,useState } from 'react';
import { Platform,Pressable,Text,TextInput,View } from 'react-native';
import { type FinancialProof,type Transfer } from '../../features/finance-banking';
import { parseMoneyInput } from '../../features/finance';
import { money } from '../../features/dashboard';
import { api } from '../../services/api';
import { StoreSelect } from '../stores/StoreControls';
import { Action,s } from './FinanceUI';
import { FinancialProofInput } from './FinancialProof';

export function FinanceTransferOutcome({entry,canRestock,onSaved}:{entry:Transfer;canRestock:boolean;onSaved:(status:string)=>void}){
  const noCash=entry.expectedCashAmount===0;
  const [status,setStatus]=useState(noCash?'SUCCEEDED':'UNKNOWN'),[amount,setAmount]=useState(String(entry.expectedCashAmount)),[reference,setReference]=useState(entry.bankReference),[at,setAt]=useState(()=>new Date(Date.now()+7*3600000).toISOString().slice(0,16)),[reason,setReason]=useState(''),[proof,setProof]=useState<FinancialProof|null>(null),[verified,setVerified]=useState(false),[restock,setRestock]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');const lock=useRef(false);
  const submit=async()=>{
    if(lock.current)return;setError('');
    try{
      if(reason.trim().length<5)throw new Error('Nhập nội dung đối chiếu ít nhất 5 ký tự.');
      const known=status!=='UNKNOWN';
      if(known&&!verified)throw new Error('Xác nhận đã kiểm tra kết quả trước khi lưu.');
      if(known&&!noCash&&(!proof||!/^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}$/.test(at)))throw new Error('Cần ngày thực tế và ảnh chứng từ.');
      const actual=status==='SUCCEEDED'?parseMoneyInput(amount):null;
      if(actual!==null&&(!Number.isInteger(actual)||actual!==entry.expectedCashAmount))throw new Error('Tiền thực chuyển phải khớp số nguyên đồng đã tính.');
      if(status==='SUCCEEDED'&&!noCash&&!reference.trim())throw new Error('Nhập mã giao dịch ngân hàng thực tế.');
      lock.current=true;setBusy(true);
      await api.request(`/admin/marketplace-finance/transfers/${entry.id}/outcome`,'PUT',{status,amount:entry.amount,cashAmount:actual,bankReference:noCash?'':reference.trim(),executedAt:known&&!noCash?new Date(`${at}:00+07:00`).toISOString():null,bankResultVerified:known,evidence:known&&!noCash?proof:null,reason:reason.trim(),expectedRevision:entry.revision,restockReturnedItems:status==='SUCCEEDED'&&canRestock&&restock});
      onSaved(status);
    }catch(e){setError(e instanceof Error?e.message:'Chưa ghi nhận được kết quả chuyển tiền.');}finally{lock.current=false;setBusy(false);}
  };
  return <View style={{gap:12,borderTopWidth:1,borderTopColor:'#E9EAF0',paddingTop:12}}>
    <StoreSelect label="Kết quả thực hiện" value={status} options={noCash?[{key:'SUCCEEDED',label:'Hoàn tất khoản chỉ làm tròn'}]:[{key:'UNKNOWN',label:'Chưa rõ kết quả ngân hàng'},{key:'SUCCEEDED',label:'Đã chuyển thành công, đã đối chiếu'},{key:'VERIFIED_FAILED',label:'Ngân hàng xác minh chuyển thất bại'}]} onChange={value=>{setStatus(value);setVerified(false);}}/>
    {status==='UNKNOWN'&&<Text style={[s.body,{color:'#986414'}]}>Tiền vẫn được giữ và nghĩa vụ chi trả còn nguyên. Cần kiểm tra lần này trước khi tạo một lần chuyển khác.</Text>}
    {status==='SUCCEEDED'&&<View style={s.field}><Text style={s.body}>Số tiền thực chuyển (đ)</Text><TextInput accessibilityLabel="Số tiền thực chuyển" value={amount} onChangeText={setAmount} editable={!busy&&!noCash} keyboardType="numeric" style={s.input}/><Text style={s.small}>Trong sổ: {money(entry.amount)} · Cần chuyển: {money(entry.expectedCashAmount)} · Chênh lệch làm tròn: {money(entry.amount-entry.expectedCashAmount)}</Text></View>}
    {!noCash&&<TextInput accessibilityLabel="Mã ngân hàng của lần chuyển tiền" value={reference} onChangeText={setReference} editable={!busy} maxLength={150} placeholder="Mã giao dịch ngân hàng" style={s.input}/>}
    {status!=='UNKNOWN'&&!noCash&&<><View style={s.field}><Text style={s.body}>Thời điểm ngân hàng xác nhận (giờ Việt Nam)</Text>{Platform.OS==='web'?createElement('input',{type:'datetime-local',value:at,'aria-label':'Thời điểm ngân hàng xác nhận',disabled:busy,onChange:(e:{target:{value:string}})=>setAt(e.target.value),style:{minHeight:42,padding:10,border:'1px solid #DFE1E7',borderRadius:7,fontSize:12,maxWidth:'100%'}}):<TextInput accessibilityLabel="Thời điểm ngân hàng xác nhận" value={at} onChangeText={setAt} style={s.input}/>}</View><FinancialProofInput label="Ảnh chứng từ kết quả chuyển tiền" value={proof} onChange={setProof} onError={setError} disabled={busy}/></>}
    <TextInput accessibilityLabel="Nội dung đối chiếu lần chuyển tiền" value={reason} onChangeText={setReason} editable={!busy} multiline maxLength={2000} placeholder="Nêu kết quả kiểm tra và căn cứ…" style={[s.input,{minHeight:80}]}/>
    {status!=='UNKNOWN'&&<Pressable accessibilityRole="checkbox" accessibilityState={{checked:verified,disabled:busy}} disabled={busy} onPress={()=>setVerified(v=>!v)}><Text style={s.body}>{verified?'☑':'☐'} {noCash?'Đã kiểm tra khoản làm tròn, không phát sinh chuyển tiền':'Đã kiểm tra tiền đi từ tài khoản sàn và đúng kết quả ngân hàng'}</Text></Pressable>}
    {status==='SUCCEEDED'&&canRestock&&<Pressable accessibilityRole="checkbox" accessibilityState={{checked:restock,disabled:busy}} disabled={busy} onPress={()=>setRestock(v=>!v)}><Text style={s.body}>{restock?'☑':'☐'} Nhập lại đúng số lượng hàng trả đã nhận</Text></Pressable>}
    <Action title={busy?'Đang lưu…':status==='UNKNOWN'?'Ghi nhận chưa rõ kết quả':noCash?'Hoàn tất xử lý làm tròn':'Xác nhận kết quả đã đối chiếu'} primary disabled={busy} onPress={()=>void submit()}/>
    {!!error&&<Text role="alert" style={s.error}>{error}</Text>}
  </View>;
}
