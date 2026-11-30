import { useRef,useState } from 'react';
import { Pressable,Text,TextInput,View } from 'react-native';
import { bankingLabels,readBankAccount,readBankAccounts,readBankDetails,readTransferContext,readTransferHistory,type BankDetails,type Transfer } from '../../features/finance-banking';
import { useFinance } from '../../features/useFinance';
import { money } from '../../features/dashboard';
import { api } from '../../services/api';
import { StoreSelect } from '../stores/StoreControls';
import { Action,Panel,RequestState,s,time } from './FinanceUI';
import { FinanceBankVerification } from './FinanceBankVerification';
import { FinanceTransferOutcome } from './FinanceTransferOutcome';
import { FinancialProofView } from './FinancialProof';
import { FinancialHistory } from './FinancialHistory';

export function FinanceTransferPanel({type,id,approved,revision,onFinished,canRestock=false}:{type:'WITHDRAWAL'|'REFUND';id:string;approved:boolean;revision:number;onFinished:()=>void;canRestock?:boolean}){
  const [local,setLocal]=useState(0),[choice,setChoice]=useState(''),[reason,setReason]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[verifyOpen,setVerifyOpen]=useState(false),[restock,setRestock]=useState(false),[recipient,setRecipient]=useState<{id:string;details:BankDetails}|null>(null);const key=useRef(crypto.randomUUID()),lock=useRef(false);const version=revision+local,refresh=()=>setLocal(v=>v+1);
  const history=useFinance(`/admin/marketplace-finance/transfers/history/${type}/${id}`,readTransferHistory,version);
  const context=useFinance(approved?`/admin/marketplace-finance/transfers/context/${type}/${id}`:null,readTransferContext,version),ctx=context.data;
  const banks=useFinance(ctx&&ctx.expectedCashAmount>0?`/marketplace/bank-accounts?ownerAccountId=${ctx.ownerAccountId}`:null,readBankAccounts,version);
  const relevant=banks.data?.filter(b=>b.purpose===ctx?.purpose&&b.storeId===ctx?.storeId)??[],verified=relevant.filter(b=>b.status==='VERIFIED'),selected=verified.find(b=>b.id===(choice||verified[0]?.id));
  const active=history.data?.find(t=>t.status==='PROCESSING'||t.status==='UNKNOWN'),done=history.data?.some(t=>t.status==='SUCCEEDED');
  const register=async()=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');try{const bank=readBankAccount(await api.request(`/marketplace/bank-accounts/from-withdrawal/${id}`,'POST'));setChoice(bank.id);setVerifyOpen(true);refresh();}catch(e){setError(e instanceof Error?e.message:'Chưa đăng ký được thông tin xác minh.');}finally{lock.current=false;setBusy(false);}};
  const prepare=async()=>{
    if(lock.current||!ctx)return;setError('');
    let attempted=false;
    try{
      if(reason.trim().length<5)throw new Error('Nhập nội dung thực hiện ít nhất 5 ký tự.');
      if(ctx.expectedCashAmount>0&&!selected)throw new Error('Cần chọn tài khoản đã xác minh đúng người nhận.');
      lock.current=true;setBusy(true);attempted=true;
      if(ctx.bookAmount===0){await api.request(`/admin/marketplace-finance/transfers/non-cash-refunds/${id}`,'PUT',{reason:reason.trim(),restockReturnedItems:canRestock&&restock});onFinished();return;}
      await api.request('/admin/marketplace-finance/transfers','POST',{id:key.current,subjectType:type,subjectId:id,bankAccountId:ctx.expectedCashAmount>0?selected!.id:null,expectedAmount:ctx.bookAmount,expectedBankRevision:ctx.expectedCashAmount>0?selected!.revision:'00000000-0000-0000-0000-000000000000',reason:reason.trim()});refresh();
    }catch(e){setError(e instanceof Error?e.message:'Chưa chuẩn bị được khoản chuyển.');if(attempted)refresh();}finally{lock.current=false;setBusy(false);}
  };
  const viewRecipient=async()=>{if(!active?.bankAccountId)return;setError('');try{setRecipient({id:active.id,details:readBankDetails(await api.request(`/marketplace/bank-accounts/${active.bankAccountId}/details`))});}catch(e){setError(e instanceof Error?e.message:'Không xem được tài khoản nhận tiền.');}};
  const finished=(status:string)=>{if(status==='SUCCEEDED'||status==='VERIFIED_FAILED'&&type==='WITHDRAWAL')onFinished();else refresh();};
  return <Panel title={type==='WITHDRAWAL'?'Chuyển tiền từ sàn cho cửa hàng':'Thực hiện nghĩa vụ hoàn tiền'}>
    <RequestState loading={history.loading||context.loading||banks.loading} error={history.error||context.error||banks.error} onRetry={refresh}/>
    {ctx&&<View style={[s.row,{alignItems:'stretch'}]}><Amount label="Số tiền trong sổ" value={ctx.bookAmount}/><Amount label="Số tiền cần thực chuyển" value={ctx.expectedCashAmount}/><Amount label="Chênh lệch làm tròn" value={ctx.bookAmount-ctx.expectedCashAmount}/></View>}
    {approved&&ctx?.status==='APPROVED'&&!history.loading&&!history.error&&!active&&!done&&<>
      {ctx.expectedCashAmount>0?<><Text style={s.small}>Nhân viên chuyển tiền từ tài khoản sàn qua ngân hàng, sau đó kiểm tra kết quả và xác nhận trên hệ thống.</Text>
        {!!verified.length&&<StoreSelect label="Tài khoản đã xác minh" value={selected?.id??''} options={verified.map(b=>({key:b.id,label:`${b.bankName} · ${b.maskedAccountNumber}`}))} onChange={setChoice}/>}
        {type==='WITHDRAWAL'&&<Action title="Lấy tài khoản shop đã đăng ký trong yêu cầu rút" disabled={busy} onPress={()=>void register()}/>}
        {!relevant.length&&type==='REFUND'&&!banks.loading&&<Text style={[s.body,{color:'#986414'}]}>Khách chưa đăng ký tài khoản nhận hoàn tiền. Khách có thể bổ sung tại phần thông tin nhận hoàn tiền của mình.</Text>}
        {!!relevant.length&&<><Action title={verifyOpen?'Ẩn phần xác minh thụ hưởng':'Kiểm tra / xác minh tài khoản thụ hưởng'} onPress={()=>setVerifyOpen(v=>!v)}/>{(verifyOpen||!verified.length)&&relevant.map(bank=><FinanceBankVerification key={`${bank.id}/${bank.revision}`} bank={bank} revision={version} onSaved={refresh}/>)}</>}
      </>:<Text style={s.small}>Không phát sinh tiền chuyển ngân hàng. Chỉ hoàn tất phần nghiệp vụ và ghi nhận chênh lệch làm tròn nếu có.</Text>}
      <TextInput accessibilityLabel="Nội dung chuẩn bị khoản chi" value={reason} onChangeText={setReason} editable={!busy} maxLength={2000} placeholder="Nội dung thực hiện theo nghĩa vụ đã duyệt…" style={s.input}/>
      {ctx.bookAmount===0&&canRestock&&<Pressable accessibilityRole="checkbox" accessibilityState={{checked:restock}} onPress={()=>setRestock(v=>!v)}><Text style={s.body}>{restock?'☑':'☐'} Nhập lại đúng số lượng hàng đã nhận</Text></Pressable>}
      <Action title={busy?'Đang lưu…':ctx.bookAmount===0?'Hoàn tất khoản không phát sinh tiền chuyển':'Chuẩn bị lần thực hiện'} primary disabled={busy||banks.loading} onPress={()=>void prepare()}/>
    </>}
    {active&&<><Text style={[s.body,{fontWeight:'700',color:'#986414'}]}>{bankingLabels[active.status]}</Text><Text style={s.small}>Người nhận: {active.bankName||'Không phát sinh chuyển khoản'} {active.maskedAccountNumber} · Cần chuyển {money(active.expectedCashAmount)}</Text>
      {active.bankAccountId&&<><Action title="Xem thông tin nhận tiền của lần này" onPress={()=>void viewRecipient()}/>{recipient?.id===active.id&&<View style={{gap:4}}><Text selectable style={s.body}>{recipient.details.bankName} · {recipient.details.accountNumber}</Text><Text selectable style={s.body}>Chủ tài khoản: {recipient.details.accountHolder}</Text></View>}<Text selectable style={s.small}>Nội dung gợi ý: {type==='REFUND'?'HOAN':'RUT'} {active.id.replace(/-/g,'').slice(0,12).toUpperCase()}</Text></>}
      <FinanceTransferOutcome key={`${active.id}/${active.revision}`} entry={active} canRestock={canRestock} onSaved={finished}/></>}
    {!!error&&<Text role="alert" style={s.error}>{error}</Text>}
    {history.data?.map(entry=><TransferHistory key={`${entry.id}/${entry.revision}`} entry={entry} revision={version}/>)}
  </Panel>;
}
function Amount({label,value}:{label:string;value:number}){return <View style={{flex:1,flexBasis:180,padding:12,borderRadius:7,backgroundColor:'#F7F8FB',gap:5}}><Text style={s.small}>{label}</Text><Text style={[s.body,{fontWeight:'700'}]}>{money(value)}</Text></View>;}
function TransferHistory({entry,revision}:{entry:Transfer;revision:number}){
  const [events,setEvents]=useState(false);
  return <View style={{gap:8,paddingTop:12,borderTopWidth:1,borderTopColor:'#E9EAF0'}}><Text style={[s.body,{fontWeight:'700'}]}>{bankingLabels[entry.status]} · {time(entry.createdAt)}</Text><Text style={s.body}>Trong sổ {money(entry.amount)}{entry.actualCashAmount!==null?` · Thực chuyển ${money(entry.actualCashAmount)} · Chênh lệch ${money(entry.roundingDifference??0)}`:''}</Text>
    {!!entry.bankReference&&<Text selectable style={s.small}>Tham chiếu: {entry.bankReference}{entry.executedAt?` · ${time(entry.executedAt)}`:''}</Text>}<Text style={s.small}>{entry.reason}</Text>
    {entry.proofId&&<FinancialProofView id={entry.proofId}/>}
    <Action title={events?'Ẩn lịch sử thao tác':'Lịch sử thao tác / người thực hiện'} onPress={()=>setEvents(v=>!v)}/>{events&&<FinancialHistory path={`/admin/marketplace-finance/transfers/${entry.id}/history`} revision={revision}/>}
  </View>;
}
