import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { api } from '../../services/api';
import { ApiError } from '../../services/client';
import { money } from '../../features/dashboard';
import { useFinanceOverview } from '../../features/useFinanceOverview';
import { readShippingDetail, shippingActions, shippingCauses, shippingCommandId, vietnamDateTimeInput, vietnamInputToInstant, type ShippingDetail } from '../../features/shipping-liability';
import { colors } from '../../theme';
import { v } from './FinanceOverviewUI';

type Mode='liability'|'invoice-adjustments'|'customer-deduction'|'customer-deduction-release';
type Attempt={mode:Mode;body:Record<string,unknown>};
const modes:readonly Mode[]=['liability','invoice-adjustments','customer-deduction','customer-deduction-release'];
const modeLabels:Record<Mode,string>={liability:'Xác định trách nhiệm','invoice-adjustments':'Điều chỉnh hóa đơn','customer-deduction':'Khấu trừ phí hoàn','customer-deduction-release':'Gỡ khấu trừ phí hoàn'};
const pending=new Map<string,Attempt>();
function loadAttempt(key:string):Attempt|null{
  if(pending.has(key))return pending.get(key)!;
  if(typeof sessionStorage==='undefined')return null;
  const text=sessionStorage.getItem(key);if(!text)return null;
  const saved=JSON.parse(text) as Attempt;
  if(!modes.includes(saved.mode)||!saved.body||typeof saved.body.commandId!=='string')throw new Error('Cần kiểm tra yêu cầu tài chính đang lưu trước khi tiếp tục.');
  pending.set(key,saved);return saved;
}
function remember(key:string,value:Attempt|null){
  if(value){if(typeof sessionStorage!=='undefined')sessionStorage.setItem(key,JSON.stringify(value));pending.set(key,value);}
  else{if(typeof sessionStorage!=='undefined')sessionStorage.removeItem(key);pending.delete(key);}
}
const dateLabel=(date:string)=>new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'}).format(new Date(date));

export function ShippingChargePanel({id,onChanged}:{id:string;onChanged:()=>void}){
  const key=`bca-shipping-operation/v1/${api.getSnapshot().user?.id??'admin'}/${id}`;
  const [stored]=useState(()=>{try{return {attempt:loadAttempt(key),error:''};}catch{return {attempt:null,error:'Không đọc được yêu cầu đang lưu. Có thể xem lịch sử; cần đối soát yêu cầu cũ trước khi tạo giao dịch mới.'};}});
  const [attempt,setAttempt]=useState<Attempt|null>(stored.attempt),[revision,setRevision]=useState(0),[mode,setMode]=useState<Mode|null>(stored.attempt?.mode??null);
  const [busy,setBusy]=useState(false),[error,setError]=useState(stored.error),[cause,setCause]=useState(''),[caseId,setCaseId]=useState('');
  const [amount,setAmount]=useState(''),[invoice,setInvoice]=useState(''),[evidence,setEvidence]=useState(''),[reason,setReason]=useState(''),[at,setAt]=useState(()=>vietnamDateTimeInput());
  const [version,setVersion]=useState(''),[publication,setPublication]=useState(''),[publishedAt,setPublishedAt]=useState(''),[disclosure,setDisclosure]=useState(''),[disclosedAt,setDisclosedAt]=useState('');
  const state=useFinanceOverview(`/admin/marketplace-finance/shipping-charges/${encodeURIComponent(id)}`,readShippingDetail,revision);
  const locked=busy||attempt!==null||!!stored.error;
  function body(data:ShippingDetail):Record<string,unknown>{
    if(!mode)throw new Error('Chọn nghiệp vụ cần cập nhật.');
    if(!evidence.trim()||!reason.trim())throw new Error('Cần tham chiếu chứng từ và nội dung xác nhận.');
    const parents=new Set(data.history.map(h=>h.previousEventId));const leaf=data.history.find(h=>!parents.has(h.id));
    const base={commandId:shippingCommandId(),evidenceReference:evidence.trim(),reason:reason.trim(),previousEventId:leaf?.id??null};
    const selected=data.cases.find(c=>c.id===caseId);
    if(mode==='liability'){
      if(!shippingCauses.some(c=>c[0]===cause))throw new Error('Chọn nguyên nhân xác định trách nhiệm.');
      if(['SHOP_FAULT','PLATFORM_FAULT','CUSTOMER_CHANGE_AFTER_DELIVERY'].includes(cause)&&!selected)throw new Error('Chọn hồ sơ đã có kết luận.');
      return {...base,cause,caseType:selected?.type??'',caseId:selected?.id??null,customerPolicy:cause==='CUSTOMER_CHANGE_AFTER_DELIVERY'?{
        version:version.trim(),publicationReference:publication.trim(),publishedAt:vietnamInputToInstant(publishedAt),disclosureReference:disclosure.trim(),disclosedAt:vietnamInputToInstant(disclosedAt),
      }:null};
    }
    const number=Number(amount);if(!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(amount.trim())||!Number.isFinite(number)||!Number.isSafeInteger(Math.round(number*100)))throw new Error('Nhập số tiền bằng chữ số, tối đa 2 số lẻ và dùng dấu chấm cho phần lẻ.');
    if(mode==='invoice-adjustments'){
      if(!invoice.trim())throw new Error('Cần mã hóa đơn GHN.');
      return {...base,actualTotal:number,invoiceReference:invoice.trim(),occurredAt:vietnamInputToInstant(at)};
    }
    if(number<=0||!selected||selected.type!=='REFUND'||selected.status!=='APPROVED')throw new Error('Chọn khoản hoàn đã duyệt và số phí lớn hơn 0.');
    return {...base,refundId:selected.id,amount:number};
  }
  async function submit(){
    if(busy||stored.error)return;
    setError('');setBusy(true);
    try{
      if(!attempt&&!state.data)throw new Error('Cần tải chi tiết phí trước khi cập nhật.');
      const current=attempt??{mode:mode!,body:body(state.data!)};
      remember(key,current);setAttempt(current);
      await api.request(`/admin/marketplace-finance/shipping-charges/${encodeURIComponent(id)}/${current.mode}`,'POST',current.body,String(current.body.commandId),{timeoutMs:60000});
      remember(key,null);setAttempt(null);setMode(null);setAmount('');setReason('');setEvidence('');setRevision(n=>n+1);onChanged();
    }catch(e){
      if(e instanceof ApiError&&e.status>=400&&e.status<500){try{remember(key,null);}catch{/* Keep the rejected request recoverable on a later reload. */}setAttempt(null);setRevision(n=>n+1);}
      setError(e instanceof Error?e.message:'Chưa xác nhận được kết quả cập nhật.');
    }finally{setBusy(false);}
  }
  const field=(label:string,value:string,change:(value:string)=>void,placeholder?:string)=><View style={{gap:4}}><Text style={v.label}>{label}</Text><TextInput accessibilityLabel={label} editable={!locked} value={value} onChangeText={change} placeholder={placeholder} style={{borderWidth:1,borderColor:'#DDE1E9',borderRadius:7,padding:10,color:colors.text,fontSize:13}}/></View>;
  const action=(label:string,press:()=>void,disabled=false)=><Pressable key={label} accessibilityRole="button" disabled={disabled} onPress={press} style={{padding:9,borderWidth:1,borderColor:'#E1E5EC',borderRadius:7,opacity:disabled?.45:1}}><Text style={[v.label,{color:colors.primary}]}>{label}</Text></Pressable>;
  return <View style={{gap:12,paddingTop:8}}>
    <Text style={[v.label,{fontWeight:'700'}]}>Trách nhiệm và đối soát phí hiện tại</Text>
    {state.loading&&<ActivityIndicator color={colors.primary}/>}
    {!!state.error&&<Text role="alert" style={{color:colors.primary}}>{state.error}</Text>}
    {!!error&&<Text role="alert" style={{color:colors.primary}}>{error}</Text>}
    {attempt&&<View style={{gap:8}}><Text style={v.label}>Chưa xác nhận kết quả của yêu cầu trước. Gửi lại cùng yêu cầu để lấy kết quả, giữ nguyên số tiền và chứng từ.</Text>{action(busy?'Đang đối soát…':'Gửi lại cùng yêu cầu',()=>void submit(),busy)}</View>}
    {state.data&&<>
      <Text style={v.muted}>Tính đến {dateLabel(state.data.asOf)}</Text>
      {!state.data.actualConfirmed&&<Text style={v.label}>Chờ hóa đơn GHN thực tế · Báo giá: {money(state.data.estimatedAmount)}</Text>}
      {([['Phí đã ghi nhận',state.data.amount],['Sàn chịu',state.data.platformCost],['Shop chịu',state.data.shopLiability],['Khách chịu',state.data.customerLiability],['Chờ xác định trách nhiệm',state.data.unassignedLiability],['GHN miễn/giảm đã xác nhận',state.data.carrierLiability],['Đã thanh toán GHN',state.data.paid+state.data.offset],['Còn phải trả GHN',state.data.carrierPayable],['GHN cần hoàn lại',state.data.carrierRefundReceivable]] as const).map(([label,value])=><View key={label} style={v.between}><Text style={v.label}>{label}</Text><Text style={v.amount}>{money(value)}</Text></View>)}
      {state.data.shopLiability>0&&<Text style={v.muted}>Đã thu hồi từ số dư/quyết toán: {money(state.data.shopRecovered)} · {state.data.shopDebt===null?'Lịch sử khấu trừ cũ cần đối soát':`Công nợ phí còn lại: ${money(state.data.shopDebt)}`}</Text>}
      {(state.data.customerDeductionReserved>0||state.data.customerRecovered>0)&&<Text style={v.muted}>Phí hoàn chờ khấu trừ: {money(state.data.customerDeductionReserved)} · Đã khấu trừ khi hoàn tiền thành công: {money(state.data.customerRecovered)}</Text>}
      {state.data.originalShippingRefundReserved>0&&<Text style={v.muted}>Phí ship ban đầu đã duyệt hoàn: {money(state.data.originalShippingRefundReserved)} · Đã hoàn thành: {money(state.data.originalShippingRefundPaid)}</Text>}
      {state.data.customerRefundDue>0&&<Text style={v.label}>Cần đối soát khoản phí hoàn trả lại khách: {money(state.data.customerRefundDue)}</Text>}
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{modes.map(m=>action(modeLabels[m],()=>{setMode(mode===m?null:m);setError('');setCaseId('');setAmount('');setReason('');setEvidence('');},locked||!state.data?.actualConfirmed&&(m==='customer-deduction'||m==='customer-deduction-release')))}</View>
      {mode&&!attempt&&!stored.error&&<View style={{gap:10,padding:12,borderWidth:1,borderColor:'#E5E8EF',borderRadius:8}}>
        <Text style={[v.label,{fontWeight:'700'}]}>{modeLabels[mode]}</Text>
        {mode==='liability'&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{shippingCauses.map(([code,label])=><Pressable key={code} accessibilityRole="radio" accessibilityState={{checked:cause===code}} disabled={locked} onPress={()=>setCause(code)} style={{padding:8,borderRadius:7,backgroundColor:cause===code?'#FFECEF':'#F5F6FA'}}><Text style={v.label}>{label}</Text></Pressable>)}</View>}
        {mode==='liability'&&(cause==='SHOP_FAULT'||cause==='PLATFORM_FAULT')&&<Text style={v.label}>Phí ship gốc sẽ được duyệt hoàn thêm: {money(Math.max(0,state.data.originalCustomerShippingPaid-state.data.originalShippingRefundReserved))}. Phí thực tế được phân bổ theo kết luận; tiền chỉ thực chi khi hoàn tiền thành công.</Text>}
        {(mode!=='invoice-adjustments')&&<View style={{gap:6}}><Text style={v.label}>Hồ sơ có kết luận</Text>{state.data.cases.filter(c=>mode==='liability'||c.type==='REFUND'&&c.status==='APPROVED'&&c.mode==='RETURN_REFUND').map(c=><Pressable key={c.id} accessibilityRole="radio" accessibilityState={{checked:caseId===c.id}} disabled={locked} onPress={()=>setCaseId(c.id)} style={{padding:8,borderWidth:1,borderColor:caseId===c.id?colors.primary:'#E1E5EC',borderRadius:7}}><Text numberOfLines={2} style={v.label}>{c.type==='COMPLAINT'?'Khiếu nại':'Hoàn tiền'} · {c.description}</Text><Text style={v.muted}>{dateLabel(c.createdAt)}{c.customerRefundAmount!==null?` · Còn phải hoàn: ${money(c.customerRefundAmount)}`:''}</Text></Pressable>)}{!state.data.cases.length&&<Text style={v.muted}>Chưa có hồ sơ đã kết luận của đơn này.</Text>}</View>}
        {mode!=='liability'&&field(mode==='invoice-adjustments'?'Tổng hóa đơn thực tế sau điều chỉnh':'Số phí hoàn cần cập nhật',amount,setAmount,'Số tiền VND')}
        {mode==='invoice-adjustments'&&<>{field('Mã hóa đơn GHN',invoice,setInvoice)}{field('Thời điểm ghi điều chỉnh (giờ Việt Nam)',at,setAt,'YYYY-MM-DDTHH:mm')}</>}
        {mode==='liability'&&cause==='CUSTOMER_CHANGE_AFTER_DELIVERY'&&<>
          <Text style={v.muted}>Cần chính sách đã công bố áp dụng và bằng chứng khách được thông báo trước yêu cầu trả hàng.</Text>
          {field('Phiên bản chính sách',version,setVersion)}{field('Tham chiếu công bố chính sách',publication,setPublication)}{field('Thời điểm công bố (giờ Việt Nam)',publishedAt,setPublishedAt,'YYYY-MM-DDTHH:mm')}
          {field('Bằng chứng thông báo cho khách',disclosure,setDisclosure)}{field('Thời điểm thông báo (giờ Việt Nam)',disclosedAt,setDisclosedAt,'YYYY-MM-DDTHH:mm')}
        </>}
        {field('Tham chiếu chứng từ',evidence,setEvidence)}{field('Nội dung xác nhận',reason,setReason)}
        {action(busy?'Đang cập nhật…':'Xác nhận cập nhật',()=>void submit(),busy)}
      </View>}
      <Text style={[v.label,{fontWeight:'700'}]}>Lịch sử phí</Text>
      {!state.data.history.length&&<Text style={v.muted}>Dữ liệu cũ chưa có nhật ký điều chỉnh.</Text>}
      {state.data.history.map(h=><View key={h.id} style={{gap:3,paddingVertical:7,borderBottomWidth:1,borderBottomColor:'#ECEEF3'}}><Text style={v.label}>{shippingActions[h.kind as keyof typeof shippingActions]??h.kind} · {dateLabel(h.occurredAt)}</Text><Text style={v.muted}>{h.reference} · {h.evidenceReference}</Text><Text style={v.label}>{h.kind==='CUSTOMER_DEDUCTION'?`Phí hoàn trong khoản hoàn tiền: ${money(h.customerRecoveryAmount)}`:`Thay đổi phí GHN: ${money(h.amount)} · Sàn: ${money(h.platformCost)} · Shop: ${money(h.shopLiability)} · Khách: ${money(h.customerLiability)}`}</Text></View>)}
    </>}
    {action('Tải lại chi tiết',()=>setRevision(n=>n+1),busy)}
  </View>;
}
