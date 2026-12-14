import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { api } from '../../services/api';
import { ApiError } from '../../services/client';
import { money } from '../../features/dashboard';
import { useFinanceOverview } from '../../features/useFinanceOverview';
import { readShippingDetail, shippingActions, shippingCauses, shippingCommandId, vietnamDateTimeInput, vietnamInputToInstant, shippingWorkflowActions, shippingCauseReason, shippingNeedsCase, shippingCasesFor, shippingAttemptRejected, shippingDeductionLimit, type ShippingMode, type ShippingDetail } from '../../features/shipping-liability';
import { colors } from '../../theme';
import { v } from './FinanceOverviewUI';

type Mode=ShippingMode;
type Attempt={mode:Mode;body:Record<string,unknown>};
const modes:readonly Mode[]=['liability','invoice-adjustments','customer-deduction','customer-deduction-release'];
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
  const [historyOpen,setHistoryOpen]=useState(false),[unavailableOpen,setUnavailableOpen]=useState(false);
  const state=useFinanceOverview(`/admin/marketplace-finance/shipping-charges/${encodeURIComponent(id)}`,readShippingDetail,revision);
  const locked=busy||attempt!==null||!!stored.error;
  function body(data:ShippingDetail):Record<string,unknown>{
    if(!mode)throw new Error('Chọn nghiệp vụ cần cập nhật.');
    const blocked=shippingWorkflowActions(data).find(a=>a.mode===mode)?.blockedReason;
    if(blocked)throw new Error(blocked);
    const evidenceReference=mode==='invoice-adjustments'?invoice.trim():evidence.trim();
    if(!evidenceReference||!reason.trim())throw new Error('Cần mã chứng từ và nội dung xác nhận.');
    const parents=new Set(data.history.map(h=>h.previousEventId));const leaf=data.history.find(h=>!parents.has(h.id));
    const base={commandId:shippingCommandId(),evidenceReference,reason:reason.trim(),previousEventId:leaf?.id??null};
    const selected=shippingCasesFor(data,mode,cause).find(c=>c.id===caseId);
    if(mode==='liability'){
      if(!shippingCauses.some(c=>c[0]===cause))throw new Error('Chọn nguyên nhân xác định trách nhiệm.');
      const causeError=shippingCauseReason(data,cause);if(causeError)throw new Error(causeError);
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
    if(number>shippingDeductionLimit(data,mode,selected.id))throw new Error('Số tiền vượt quá khoản có thể khấu trừ hoặc gỡ giữ của hồ sơ này.');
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
      if(e instanceof ApiError&&shippingAttemptRejected(e.status)){try{remember(key,null);}catch{/* Keep the rejected request recoverable on a later reload. */}setAttempt(null);setRevision(n=>n+1);}
      setError(e instanceof Error?e.message:'Chưa xác nhận được kết quả cập nhật.');
    }finally{setBusy(false);}
  }
  const field=(label:string,value:string,change:(value:string)=>void,placeholder?:string)=><View style={{gap:5}}><Text style={v.label}>{label} *</Text><TextInput accessibilityLabel={label} editable={!locked} value={value} onChangeText={change} placeholder={placeholder} style={{minHeight:44,borderWidth:1,borderColor:'#DDE1E9',borderRadius:8,padding:11,color:colors.text,fontSize:13}}/></View>;
  const action=(label:string,press:()=>void,disabled=false,primary=false)=><Pressable key={label} accessibilityRole="button" accessibilityState={{disabled,busy:disabled&&busy}} disabled={disabled} onPress={press} style={{minHeight:44,justifyContent:'center',alignItems:'center',paddingHorizontal:13,paddingVertical:10,borderWidth:1,borderColor:primary?colors.primary:'#E1E5EC',backgroundColor:primary?colors.primary:'#FFF',borderRadius:8,opacity:disabled?.5:1}}><Text style={[v.label,{color:primary?'#FFF':colors.text,fontWeight:'600'}]}>{label}</Text></Pressable>;
  const data=state.data;
  const actions=data?shippingWorkflowActions(data):[];
  const selectedAction=actions.find(a=>a.mode===mode);
  const selectedCauseReason=data&&cause?shippingCauseReason(data,cause):'';
  const caseOptions=data&&mode?shippingCasesFor(data,mode,cause):[];
  const needsCase=mode==='liability'&&shippingNeedsCase(cause)||mode==='customer-deduction'||mode==='customer-deduction-release';
  const deductionLimit=data&&mode?shippingDeductionLimit(data,mode,caseId):0;
  const policyHint=mode==='liability'&&cause==='CUSTOMER_CHANGE_AFTER_DELIVERY'&&[version,publication,publishedAt,disclosure,disclosedAt].some(value=>!value.trim())?'Điền đầy đủ chính sách đã công bố và bằng chứng thông báo trước cho khách.':'';
  const amountHint=(mode==='customer-deduction'||mode==='customer-deduction-release')&&caseId&&amount&&(Number(amount)<=0||Number(amount)>deductionLimit)?`Số tiền phải lớn hơn 0 và không quá ${money(deductionLimit)}.`:'';
  const formHint=selectedAction?.blockedReason||selectedCauseReason||policyHint||amountHint||(!(mode==='invoice-adjustments'?invoice.trim():evidence.trim())||!reason.trim()?'Điền mã chứng từ và nội dung xác nhận để lưu.':mode==='liability'&&!cause?'Chọn tình huống xử lý.':needsCase&&!caseId?'Chọn hồ sơ liên quan trước khi lưu.':mode!=='liability'&&!amount.trim()?'Điền số tiền cần cập nhật.':'');
  function openForm(next:Mode){setMode(next);setError('');setCause('');setCaseId('');setUnavailableOpen(false);setAmount(next==='invoice-adjustments'&&data?.actualConfirmed?String(data.amount):'');setInvoice('');setReason('');setEvidence('');setAt(vietnamDateTimeInput());}
  const row=(label:string,value:number)=><View key={label} style={[v.between,{gap:12,paddingVertical:3}]}><Text style={[v.label,{flex:1}]}>{label}</Text><Text style={v.amount}>{money(value)}</Text></View>;
  return <View style={{gap:12,paddingTop:8}}>
    {state.loading&&<ActivityIndicator color={colors.primary}/>}
    {!!state.error&&<Text role="alert" style={{color:colors.primary}}>{state.error}</Text>}
    {!!error&&(!mode||attempt)&&<Text role="alert" style={{color:colors.primary}}>{error}</Text>}
    {attempt&&<View style={{gap:9,padding:14,backgroundColor:'#FFF7E8',borderRadius:10}}><Text style={[v.label,{fontWeight:'700'}]}>Cần kiểm tra kết quả yêu cầu trước</Text><Text style={v.label}>Giữ nguyên số tiền, chứng từ và mã giao dịch khi thử lại để tránh ghi nhận trùng.</Text>{action(busy?'Đang kiểm tra…':'Kiểm tra lại yêu cầu đã gửi',()=>void submit(),busy,true)}</View>}
    {data&&<>
      {data.workflow&&<View style={{gap:5}}><Text style={[v.label,{fontWeight:'700'}]}>Vận đơn {data.workflow.trackingCode||'Chưa có mã GHN'}</Text><Text style={v.muted}>Đơn {data.workflow.orderCode} · Trạng thái trên hệ thống: {shipmentLabel(data.workflow.shipmentStatus)}</Text></View>}
      <Text style={v.muted}>Loại phí: {({OUTBOUND:'Phí giao hàng',CUSTOMER_RETURN:'Phí hoàn hàng do khách trả hàng',RETURN_TO_SENDER:'Phí hoàn về sau giao thất bại',REDELIVERY:'Phí giao lại',COD:'Phí thu hộ COD',TRANSFER:'Phí chuyển tiền',SURCHARGE:'Phụ phí'} as Record<string,string>)[data.kind]??'Phí vận chuyển khác'}</Text>
      <View style={{padding:16,borderRadius:12,backgroundColor:data.actualConfirmed?'#F2F9F5':'#FFF7E9',gap:7}}>
        <Text style={[v.label,{fontWeight:'700',color:data.actualConfirmed?'#16834A':'#986515'}]}>{data.actualConfirmed?'Đã ghi nhận phí GHN':'Đang chờ phí GHN thực tế'}</Text>
        <Text style={[v.label,{lineHeight:21}]}>{data.actualConfirmed?'Phí dịch vụ là tổng phí phải thanh toán cho GHN. Phần khách trả và phần sàn hỗ trợ được theo dõi riêng bên dưới.':'Hệ thống sẽ kiểm tra GHN và tự ghi phí khi GHN xác nhận đã giao, có dữ liệu phí hợp lệ. Bạn chưa cần phân bổ bên chịu phí ở bước này.'}</Text>
        {!data.actualConfirmed&&<Text style={v.label}>Báo giá lúc đặt hàng: <Text style={{fontWeight:'700'}}>{money(data.estimatedAmount)}</Text></Text>}
        {!data.actualConfirmed&&<Text style={v.muted}>Phí thực tế: chưa có dữ liệu · Chưa ghi nhận khoản phải trả từ báo giá.</Text>}
      </View>
      {data.actualConfirmed&&<>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>{[['Phí dịch vụ GHN',data.amount],['Còn phải trả GHN',data.carrierPayable]].map(([label,value])=><View key={String(label)} style={{flex:1,minWidth:140,borderWidth:1,borderColor:'#E9ECF2',borderRadius:10,padding:14,gap:6}}><Text style={v.muted}>{label}</Text><Text style={{fontSize:21,fontWeight:'700',color:colors.text}}>{money(Number(value))}</Text></View>)}</View>
        <View style={{gap:6}}><Text style={[v.label,{fontWeight:'700'}]}>Phân bổ chi phí</Text>{row('Khách trả phí vận chuyển',data.customerLiability)}{row('Phí vận chuyển sàn chịu',data.platformCost)}{data.shopLiability>0&&row('Shop chịu',data.shopLiability)}{data.unassignedLiability>0&&row('Chờ xác định bên chịu phí',data.unassignedLiability)}{data.carrierLiability>0&&row('GHN miễn hoặc giảm phí đã xác nhận',data.carrierLiability)}</View>
        <View style={{gap:5,paddingTop:10,borderTopWidth:1,borderTopColor:'#E9ECF2'}}>{row('Đã thanh toán hoặc cấn trừ với GHN',data.paid+data.offset)}{data.offset>0&&<Text style={v.muted}>Đã cấn trừ qua đối soát: {money(data.offset)}.</Text>}{data.carrierRefundReceivable>0&&row('GHN còn phải hoàn phí',data.carrierRefundReceivable)}</View>
        {data.shopLiability>0&&<Text style={v.muted}>Đã thu hồi từ shop: {money(data.shopRecovered)} · {data.shopDebt===null?'Công nợ đang chờ đối soát':`Công nợ còn lại: ${money(data.shopDebt)}`}</Text>}
        {data.originalShippingRefundReserved>0&&<Text style={v.muted}>Phí ship đã duyệt hoàn khách: {money(data.originalShippingRefundReserved)} · Đã hoàn: {money(data.originalShippingRefundPaid)}</Text>}
        {data.customerDeductionReserved>0&&row('Phí hoàn đang giữ để khấu trừ',data.customerDeductionReserved)}
        {data.customerRecovered>0&&row('Phí hoàn đã khấu trừ',data.customerRecovered)}
        {data.customerRefundDue>0&&row('Phí hoàn cần trả lại khách',data.customerRefundDue)}
      </>}
      {!mode&&!attempt&&<View style={{gap:10,paddingTop:4}}><Text style={[v.label,{fontWeight:'700'}]}>{data.actualConfirmed?'Thao tác xử lý':'Khi đã có chứng từ phí từ GHN'}</Text>{actions.filter(a=>a.mode==='invoice-adjustments'||data.actualConfirmed&&a.mode==='liability'||!a.blockedReason).map(a=><View key={a.mode} style={{gap:5}}>{action(a.title,()=>openForm(a.mode),locked||!!a.blockedReason)}<Text style={v.muted}>{a.blockedReason||a.description}</Text></View>)}</View>}
      {mode&&!attempt&&!stored.error&&<View style={{gap:10,padding:12,borderWidth:1,borderColor:'#E5E8EF',borderRadius:8}}>
        <Text style={[v.label,{fontWeight:'700',fontSize:15}]}>{selectedAction?.title}</Text><Text style={[v.muted,{lineHeight:20}]}>{selectedAction?.description}</Text>
        {mode==='liability'&&<View accessibilityRole="radiogroup" style={{gap:7}}>{shippingCauses.filter(([code])=>unavailableOpen||!shippingCauseReason(data,code)).map(([code,label])=>{const why=shippingCauseReason(data,code);return <Pressable key={code} accessibilityRole="radio" accessibilityLabel={`${label}${why?`: ${why}`:''}`} accessibilityState={{checked:cause===code,disabled:locked||!!why}} disabled={locked||!!why} onPress={()=>{setCause(code);setCaseId('');}} style={{minHeight:44,padding:11,borderWidth:1,borderColor:cause===code?colors.primary:'#E8EBF0',borderRadius:8,backgroundColor:cause===code?'#FFF1F3':'#FFF'}}><Text style={[v.label,{fontWeight:'600',color:why?colors.muted:colors.text}]}>{cause===code?'● ':'○ '}{label}</Text>{!!why&&<Text style={[v.muted,{marginTop:3,lineHeight:18}]}>{why}</Text>}</Pressable>;})}</View>}
        {mode==='liability'&&shippingCauses.some(([code])=>shippingCauseReason(data,code))&&<Pressable accessibilityRole="button" accessibilityState={{expanded:unavailableOpen}} onPress={()=>setUnavailableOpen(!unavailableOpen)} style={{minHeight:44,justifyContent:'center'}}><Text style={v.muted}>{unavailableOpen?'Thu gọn':'Xem'} các tình huống chưa đủ điều kiện</Text></Pressable>}
        {mode==='liability'&&(cause==='SHOP_FAULT'||cause==='PLATFORM_FAULT')&&<Text style={v.label}>Phí ship gốc sẽ được duyệt hoàn thêm: {money(Math.max(0,data.originalCustomerShippingPaid-data.originalShippingRefundReserved))}. Admin thực hiện hoàn tiền riêng sau khi kiểm tra hồ sơ.</Text>}
        {needsCase&&<View style={{gap:7}}><Text style={[v.label,{fontWeight:'600'}]}>Chọn hồ sơ liên quan *</Text>{caseOptions.map(c=><Pressable key={c.id} accessibilityRole="radio" accessibilityState={{checked:caseId===c.id}} disabled={locked} onPress={()=>setCaseId(c.id)} style={{minHeight:44,padding:11,borderWidth:1,borderColor:caseId===c.id?colors.primary:'#E1E5EC',borderRadius:8}}><Text style={v.label}>{c.type==='COMPLAINT'?'Khiếu nại':'Trả hàng / hoàn tiền'} · {c.description}</Text><Text style={v.muted}>{dateLabel(c.createdAt)}{c.customerRefundAmount!==null?` · Còn phải hoàn: ${money(c.customerRefundAmount)}`:''}</Text></Pressable>)}{!caseOptions.length&&<Text style={v.muted}>Chưa có hồ sơ đủ điều kiện. Hoàn tất xử lý hồ sơ trước khi tiếp tục.</Text>}</View>}
        {mode!=='liability'&&field(mode==='invoice-adjustments'?'Tổng phí GHN trên chứng từ':'Số phí hoàn cần cập nhật',amount,setAmount,'Ví dụ: 42900')}
        {(mode==='customer-deduction'||mode==='customer-deduction-release')&&caseId&&<Text style={v.muted}>{mode==='customer-deduction'?'Có thể khấu trừ tối đa':'Có thể bỏ khấu trừ tối đa'}: {money(deductionLimit)}</Text>}
        {mode==='invoice-adjustments'&&<>
          {!!amount.trim()&&Number.isFinite(Number(amount))&&<View style={{padding:11,backgroundColor:'#F6F7FB',borderRadius:8,gap:4}}>{row('Đã ghi nhận',data.amount)}{row('Sau cập nhật',Number(amount))}{row('Chênh lệch phí',Number(amount)-data.amount)}</View>}
          {field('Mã bảng kê hoặc hóa đơn GHN',invoice,setInvoice,'Mã chứng từ do GHN cung cấp')}{field('Ngày giờ ghi nhận (giờ Việt Nam)',at,setAt,'YYYY-MM-DDTHH:mm')}<Text style={v.muted}>Nhập tổng phí cuối cùng trên chứng từ. Hệ thống ghi phần chênh lệch và giữ lịch sử; khoản này chưa phải tiền đã trả GHN. Kỳ đã khóa cần ghi ngày thuộc kỳ đang mở.</Text>
        </>}
        {mode==='liability'&&cause==='CUSTOMER_CHANGE_AFTER_DELIVERY'&&<>
          <Text style={v.muted}>Cần chính sách đã công bố áp dụng và bằng chứng khách được thông báo trước yêu cầu trả hàng.</Text>
          {field('Phiên bản chính sách',version,setVersion)}{field('Tham chiếu công bố chính sách',publication,setPublication)}{field('Thời điểm công bố (giờ Việt Nam)',publishedAt,setPublishedAt,'YYYY-MM-DDTHH:mm')}
          {field('Bằng chứng thông báo cho khách',disclosure,setDisclosure)}{field('Thời điểm thông báo (giờ Việt Nam)',disclosedAt,setDisclosedAt,'YYYY-MM-DDTHH:mm')}
        </>}
        {mode!=='invoice-adjustments'&&field('Mã hoặc đường dẫn chứng từ',evidence,setEvidence,'Mã biên bản hoặc hồ sơ đối soát')}{field('Nội dung xác nhận',reason,setReason,'Ghi rõ lý do cập nhật khoản phí này')}
        {!!error&&<Text role="alert" style={{color:colors.primary,lineHeight:20}}>{error}</Text>}
        {!!formHint&&<Text role="status" style={[v.muted,{lineHeight:19}]}>{formHint}</Text>}
        {action(busy?'Đang lưu…':mode==='liability'?'Lưu phân bổ phí':mode==='invoice-adjustments'?'Lưu phí GHN':'Lưu khoản khấu trừ',()=>void submit(),locked||!!formHint,true)}
        {action('Hủy thao tác',()=>{setMode(null);setError('');},locked)}
      </View>}
      <Pressable accessibilityRole="button" accessibilityState={{expanded:historyOpen}} onPress={()=>setHistoryOpen(!historyOpen)} style={{minHeight:44,justifyContent:'center',borderTopWidth:1,borderTopColor:'#ECEEF3'}}><Text style={[v.label,{fontWeight:'600'}]}>{historyOpen?'▾':'▸'} Lịch sử ghi nhận phí ({data.history.length})</Text></Pressable>
      {historyOpen&&!data.history.length&&<Text style={v.muted}>Chưa có giao dịch điều chỉnh phí.</Text>}
      {historyOpen&&data.history.map(h=><View key={h.id} style={{gap:4,paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#ECEEF3'}}><Text style={v.label}>{h.kind==='INVOICE'?(h.cause.startsWith('GHN_')?'Tự động ghi phí từ GHN':'Ghi nhận / cập nhật phí GHN'):shippingActions[h.kind as keyof typeof shippingActions]??h.kind} · {dateLabel(h.occurredAt)}</Text><Text selectable style={v.muted}>Chứng từ: {h.evidenceReference||h.reference}</Text><Text style={v.label}>{h.kind==='CUSTOMER_DEDUCTION'?`Phí hoàn trong khoản hoàn tiền: ${money(h.customerRecoveryAmount)}`:`Thay đổi phí GHN: ${money(h.amount)} · Sàn: ${money(h.platformCost)} · Shop: ${money(h.shopLiability)} · Khách: ${money(h.customerLiability)}`}</Text></View>)}
      <Text style={v.muted}>Số liệu cập nhật lúc {dateLabel(data.asOf)}</Text>
    </>}
    {!!state.error && action('Thử lại',()=>setRevision(n=>n+1),busy)}
  </View>;
}

function shipmentLabel(status:string){return ({ready_to_pick:'GHN chờ lấy hàng',picked:'GHN đã lấy hàng',delivering:'Đang giao hàng',delivered:'Đã giao thành công',DELIVERED:'Đã giao thành công',returned:'Đã hoàn về',returning:'Đang hoàn về',delivery_fail:'Giao không thành công',lost:'GHN báo mất hàng',damage:'GHN báo hỏng hàng'} as Record<string,string>)[status]??'Đang theo dõi vận đơn';}
