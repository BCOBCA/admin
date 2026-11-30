import { useRef,useState } from 'react';
import { Pressable,Text,TextInput,View } from 'react-native';
import { bankingLabels,readBankDetails,type BankAccount,type BankDetails,type FinancialProof } from '../../features/finance-banking';
import { api } from '../../services/api';
import { Action,s } from './FinanceUI';
import { FinancialProofInput,FinancialProofView } from './FinancialProof';
import { FinancialHistory } from './FinancialHistory';

export function FinanceBankVerification({bank,onSaved,revision}:{bank:BankAccount;onSaved:()=>void;revision:number}){
  const [details,setDetails]=useState<BankDetails|null>(null),[reason,setReason]=useState(''),[verified,setVerified]=useState(false),[proof,setProof]=useState<FinancialProof|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[history,setHistory]=useState(false);const lock=useRef(false);
  const view=async()=>{try{setDetails(readBankDetails(await api.request(`/marketplace/bank-accounts/${bank.id}/details`)));}catch(e){setError(e instanceof Error?e.message:'Không tải được thông tin thụ hưởng.');}};
  const save=async(status:'VERIFIED'|'REVOKED')=>{
    if(lock.current)return;setError('');
    try{
      if(reason.trim().length<5)throw new Error('Nhập kết quả kiểm tra ít nhất 5 ký tự.');
      if(status==='VERIFIED'&&(!details||!proof||!verified))throw new Error('Mở thông tin đầy đủ, đính kèm chứng từ và xác nhận đã đối chiếu quyền sở hữu.');
      lock.current=true;setBusy(true);await api.request(`/marketplace/bank-accounts/${bank.id}/verification`,'PUT',{status,reason:reason.trim(),bankOwnershipVerified:status==='VERIFIED',evidence:status==='VERIFIED'?proof:null,expectedRevision:bank.revision});onSaved();
    }catch(e){setError(e instanceof Error?e.message:'Không lưu được kết quả xác minh.');}finally{lock.current=false;setBusy(false);}
  };
  return <View style={{gap:10,borderWidth:1,borderColor:'#E5E7ED',borderRadius:8,padding:13}}>
    <View style={s.between}><Text style={[s.body,{fontWeight:'700'}]}>{bank.bankName} · {bank.maskedAccountNumber}</Text><Text style={s.small}>{bankingLabels[bank.status]}</Text></View>
    <Action title="Xem tài khoản đầy đủ" disabled={busy} onPress={()=>void view()}/>
    {details&&<View style={{gap:5,backgroundColor:'#F8F9FC',padding:12,borderRadius:6}}><Text selectable style={s.body}>Ngân hàng: {details.bankName}</Text><Text selectable style={s.body}>Số tài khoản: {details.accountNumber}</Text><Text selectable style={s.body}>Chủ tài khoản: {details.accountHolder}</Text></View>}
    {bank.status==='PENDING'&&<><Text style={s.small}>Chỉ xác minh sau khi kiểm tra tài khoản thuộc đúng cửa hàng hoặc khách được nhận tiền.</Text><FinancialProofInput label="Ảnh chứng từ xác minh thụ hưởng" value={proof} onChange={setProof} onError={setError} disabled={busy}/><Pressable accessibilityRole="checkbox" accessibilityState={{checked:verified,disabled:busy}} disabled={busy} onPress={()=>setVerified(v=>!v)}><Text style={s.body}>{verified?'☑':'☐'} Đã đối chiếu đúng chủ tài khoản hưởng thụ</Text></Pressable></>}
    {(bank.status==='PENDING'||bank.status==='VERIFIED')&&<><TextInput accessibilityLabel="Kết quả kiểm tra tài khoản thụ hưởng" value={reason} onChangeText={setReason} editable={!busy} multiline maxLength={2000} placeholder="Nội dung kiểm tra hoặc lý do ngừng sử dụng…" style={s.input}/><Action title={busy?'Đang lưu…':bank.status==='PENDING'?'Xác minh tài khoản':'Ngừng sử dụng tài khoản'} primary={bank.status==='PENDING'} disabled={busy} onPress={()=>void save(bank.status==='PENDING'?'VERIFIED':'REVOKED')}/></>}
    {!!bank.verificationProofId&&<FinancialProofView id={bank.verificationProofId} label="Xem chứng từ xác minh tài khoản"/>}
    {!!bank.reviewReason&&<Text style={s.small}>{bank.reviewReason}</Text>}
    <Action title={history?'Ẩn lịch sử xác minh':'Lịch sử xác minh tài khoản'} onPress={()=>setHistory(v=>!v)}/>{history&&<FinancialHistory path={`/marketplace/bank-accounts/${bank.id}/history`} revision={revision}/>}
    {!!error&&<Text role="alert" style={s.error}>{error}</Text>}
  </View>;
}
