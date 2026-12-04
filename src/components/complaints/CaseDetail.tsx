import { useRef, useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import { caseLabels, readCase, readComplaint, type CaseRecord } from '../../features/complaints';
import { useCaseData } from '../../features/useCaseData';
import { money } from '../../features/dashboard';
import { api } from '../../services/api';
import { colors } from '../../theme';
import { StoreSelect } from '../stores/StoreControls';
import { SupportImageViewer } from '../support/SupportImageViewer';
import { Action, Badge, Panel, RequestState, s, time } from './CaseUI';
import { ShippingConclusionFields,ShippingConclusionPanel } from './ShippingConclusionPanel';
import { emptyShippingConclusion,shippingConclusionBody,readShippingConclusion,shippingConclusionChoices } from '../../features/shipping-conclusion';

export function CaseDetail({record,section,revision,onBack,onSaved}:{record:CaseRecord;section:'COMPLAINTS'|'REFUNDS';revision:number;onBack:()=>void;onSaved:()=>void}){
  const [action,setAction]=useState(''),[reason,setReason]=useState(''),[restock,setRestock]=useState(false),[error,setError]=useState(''),[saving,setSaving]=useState(false),[image,setImage]=useState<string|null>(null);
  const lock=useRef(false);
  const [shippingDraft,setShippingDraft]=useState(emptyShippingConclusion);
  const state=useCaseData(section==='REFUNDS'?`/admin/marketplace-finance/returns/${record.id}`:null,readCase,revision);
  const complaint=useCaseData(section==='COMPLAINTS'?`/admin/marketplace-finance/complaints/${record.id}`:null,readComplaint,revision);
  const shipping=useCaseData(`/admin/marketplace-finance/shipping-conclusions/${section==='COMPLAINTS'?'COMPLAINT':'REFUND'}/${record.id}`,readShippingConclusion,revision);
  const shippingFinal=shipping.data&&!['UNDETERMINED','CARRIER_INCIDENT'].includes(shipping.data.cause);
  const c=state.data;
  const options=section==='COMPLAINTS'&&!['RESOLVED','REJECTED'].includes(record.status)?[
    {key:'AWAITING_EVIDENCE',label:'Yêu cầu bổ sung minh chứng'},{key:'REFUND_ONLY',label:'Chấp nhận hoàn tiền'},
    {key:'RETURN_REFUND',label:'Yêu cầu trả hàng rồi hoàn tiền'},{key:'NO_REFUND',label:'Kết luận không hoàn tiền'},{key:'REJECTED',label:'Không chấp nhận khiếu nại'},
  ]:section==='REFUNDS'&&c&&c.status==='PENDING'?[
    {key:'ACCEPT_RETURN',label:'Chấp nhận và yêu cầu gửi trả hàng'},{key:'REFUND_ONLY',label:'Chấp nhận chỉ hoàn tiền'},
    {key:'REJECT',label:'Không chấp nhận yêu cầu'},{key:'REQUEST_EVIDENCE',label:'Yêu cầu bổ sung minh chứng'},
    ...(c.returnReceivedAt?[{key:'APPROVE_FINANCIAL',label:'Duyệt hoàn tiền sau khi đã nhận hàng'}]:[]),
  ]:[];
  const selected=action||options[0]?.key||'';
  const inlineShipping=options.length>0&&(section==='COMPLAINTS'&&['REFUND_ONLY','RETURN_REFUND','NO_REFUND'].includes(selected)||section==='REFUNDS'&&['ACCEPT_RETURN','REFUND_ONLY'].includes(selected));
  const submit=async()=>{
    if(lock.current)return;setError('');
    try{
      if(reason.trim().length<5)throw new Error('Nhập lý do hoặc kết quả xử lý, ít nhất 5 ký tự.');
      lock.current=true;setSaving(true);
      if(inlineShipping&&(shipping.loading||shipping.error))throw new Error('Cần tải được kết luận phí hiện tại trước khi xác nhận.');
      const shippingConclusion=inlineShipping&&!shippingFinal?shippingConclusionBody(shippingDraft,record.id):null;
      if(section==='COMPLAINTS')await api.request(`/admin/marketplace-finance/complaints/${record.id}/decision`,'PUT',{
        status:['REFUND_ONLY','RETURN_REFUND','NO_REFUND'].includes(selected)?'RESOLVED':selected,reason:reason.trim(),
        outcome:['REFUND_ONLY','RETURN_REFUND','NO_REFUND'].includes(selected)?selected:null,
        refund:!complaint.data?.complaint.refundId&&['REFUND_ONLY','RETURN_REFUND'].includes(selected)?{reason:reason.trim(),mode:selected,items:[],evidence:complaint.data?.evidence??[]}:null,
        shippingConclusion,
      });
      else if(selected==='APPROVE_FINANCIAL')await api.request(`/admin/refunds/${record.id}/status`,'PUT',{status:'APPROVED',providerRefundCode:'',restockReturnedItems:restock&&!!c?.returnReceivedAt,reason:reason.trim()});
      else await api.request(`/admin/marketplace-finance/returns/${record.id}/decision`,'PUT',{decision:selected,reason:reason.trim(),evidence:[],shippingConclusion});
      onSaved();onBack();
    }catch(e){setError(e instanceof Error?e.message:'Chưa lưu được kết quả xử lý.');}finally{lock.current=false;setSaving(false);}
  };
  return <View style={{gap:16}}>
    <View style={s.between}><Action title="Quay lại khiếu nại" onPress={onBack}/><Text role="heading" aria-level={1} style={{fontSize:21,fontWeight:'700',color:colors.text}}>Chi tiết {record.code}</Text><Badge status={record.status}/></View>
    <Panel title="Thông tin yêu cầu"><Text style={s.body}>{record.storeName||'Khách hàng'} · {money(record.amount)} · {time(record.createdAt)}</Text><Text selectable style={s.body}>{record.reason}</Text></Panel>
    <RequestState loading={state.loading||complaint.loading} error={state.error||complaint.error} onRetry={onSaved}/>
    {section==='COMPLAINTS'&&!complaint.data?.complaint.refundId&&['REFUND_ONLY','RETURN_REFUND'].includes(selected)&&<Text style={s.body}>Kết luận này tạo yêu cầu hoàn toàn bộ phần tiền hàng còn có thể hoàn. Cần đối chiếu phạm vi và bằng chứng trước khi xác nhận.</Text>}
    {/* Preserved after-sales evidence, returned shipment and case history. */}
    {c&&<><Panel title="Yêu cầu và tiến trình trả hàng"><View style={s.row}><Badge status={c.returnStage}/><Text style={s.body}>{caseLabels[c.mode]??c.mode}</Text></View><Text selectable style={s.body}>{c.reason}</Text>{c.responseDueAt&&<Text style={s.small}>Shop cần phản hồi trước {time(c.responseDueAt)}.</Text>}{!!c.shopResponse&&<Text style={s.body}>Shop: {c.shopResponse}</Text>}{c.items.map(i=><View key={i.orderItemId} style={s.between}><Text style={[s.body,{flex:1}]}>{i.productName} · {i.sku} · SL {i.quantity}</Text><Text style={s.body}>{money(i.amount)}</Text></View>)}{!!c.returnTrackingCode&&<Text selectable style={s.body}>Vận đơn trả: {c.returnCarrier} · {c.returnTrackingCode}</Text>}{c.returnReceivedAt&&<Text style={s.small}>Shop nhận lại lúc {time(c.returnReceivedAt)}. Việc nhận lại hàng chưa xác nhận hoàn tiền.</Text>}
      <View style={s.row}>{c.evidence.map((url,i)=><Pressable key={url} accessibilityRole="button" accessibilityLabel={`Xem minh chứng ${i+1}`} onPress={()=>setImage(url)} style={{borderWidth:1,borderColor:colors.border,borderRadius:8,overflow:'hidden'}}><Image source={{uri:url}} style={{width:90,height:90}} resizeMode="contain"/><Text style={[s.small,{padding:6}]}>Minh chứng {i+1}</Text></Pressable>)}</View></Panel><Panel title="Lịch sử xử lý">{c.history.length?c.history.map(e=><View key={e.id} style={{gap:4,paddingBottom:10,borderBottomWidth:1,borderColor:colors.border}}><Text style={s.small}>{time(e.createdAt)} · {e.actorName||'Hệ thống'} · {caseLabels[e.action]??e.action}</Text><Text selectable style={s.body}>{e.reason}</Text></View>):<Text style={s.small}>Chưa có lịch sử theo quy trình mới.</Text>}</Panel></>}
    {complaint.data&&<><Panel title="Nội dung khiếu nại"><Text selectable style={s.body}>{complaint.data.complaint.subject}</Text><Text style={s.body}>{complaint.data.complaint.resolution}</Text><View style={s.row}>{complaint.data.evidence.map((url,i)=><Action key={url} title={`Xem minh chứng ${i+1}`} onPress={()=>setImage(url)}/>)}</View></Panel><Panel title="Lịch sử khiếu nại">{complaint.data.history.map(e=><View key={e.id} style={{gap:4}}><Text style={s.small}>{time(e.createdAt)} · {e.actorName||'Hệ thống'} · {caseLabels[e.action]??e.action}</Text><Text selectable style={s.body}>{e.reason}</Text></View>)}</Panel></>}

    {!!options.length&&<Panel title="Kết quả xử lý"><StoreSelect label="Phương án" value={selected} options={options} onChange={setAction}/><TextInput accessibilityLabel="Lý do xử lý khiếu nại" value={reason} onChangeText={setReason} multiline editable={!saving} maxLength={2000} placeholder="Nêu kết quả kiểm tra, trách nhiệm và căn cứ…" style={[s.input,{minHeight:90,textAlignVertical:'top'}]}/>
      {inlineShipping&&<><RequestState loading={shipping.loading} error={shipping.error} onRetry={onSaved}/>{shippingFinal?<Text style={s.body}>Giữ kết luận phí đã xác nhận: {shippingConclusionChoices.find(c=>c.key===shipping.data?.cause)?.label??shipping.data?.cause}</Text>:!shipping.loading&&!shipping.error&&<ShippingConclusionFields value={shippingDraft} onChange={setShippingDraft} disabled={saving}/>}</>}
      {selected==='APPROVE_FINANCIAL'&&!!c?.returnReceivedAt&&<Pressable accessibilityRole="checkbox" accessibilityState={{checked:restock}} onPress={()=>setRestock(v=>!v)}><Text style={s.body}>{restock?'☑':'☐'} Nhập lại kho cho hàng đã nhận trả</Text></Pressable>}
      <Action title={saving?'Đang lưu…':'Xác nhận kết quả'} primary disabled={saving} onPress={()=>void submit()}/>
    </Panel>}
    {!inlineShipping&&(section==='COMPLAINTS'&&record.status==='RESOLVED'||section==='REFUNDS'&&c&&(c.status==='APPROVED'||c.status==='COMPLETED'||['WAITING_RETURN','IN_TRANSIT','INSPECTING'].includes(c.returnStage)))&&<ShippingConclusionPanel caseType={section==='COMPLAINTS'?'COMPLAINT':'REFUND'} caseId={record.id} onSaved={onSaved}/>}
    {!!error&&<Text role="alert" style={s.error}>{error}</Text>}{image&&<SupportImageViewer file={{name:'Minh chứng yêu cầu trả hàng',url:image,image:true}} onClose={()=>setImage(null)}/>}
  </View>;
}
