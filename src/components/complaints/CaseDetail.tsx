import { useRef, useState } from 'react';
import { ArrowLeft, Info } from 'lucide-react-native';
import { ComplaintContent, ComplaintRequest } from './ComplaintSummary';
import { DetailPanel } from './DetailPanel';
import { Image, Linking, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { caseLabels, readCase, readComplaint, type CaseRecord } from '../../features/complaints';
import { useCaseData } from '../../features/useCaseData';
import { money } from '../../features/dashboard';
import { api } from '../../services/api';
import { colors } from '../../theme';
import { StoreSelect } from '../stores/StoreControls';
import { SupportImageViewer } from '../support/SupportImageViewer';
import { CaseThreadReply } from './CaseThreadReply';
import { Action, Badge, Panel as CasePanel, RequestState, s, time } from './CaseUI';
import { ShippingConclusionFields,ShippingConclusionPanel } from './ShippingConclusionPanel';
import { emptyShippingConclusion,shippingConclusionBody,readShippingConclusion,shippingConclusionChoices } from '../../features/shipping-conclusion';

export function CaseDetail({record,section,revision,onBack,onSaved}:{record:CaseRecord;section:'COMPLAINTS'|'REFUNDS';revision:number;onBack:()=>void;onSaved:()=>void}){
  const [action,setAction]=useState(''),[reason,setReason]=useState(''),[restockChoice,setRestock]=useState<{id:string;value:boolean}|null>(null),[error,setError]=useState(''),[saving,setSaving]=useState(false),[image,setImage]=useState<string|null>(null);
  const lock=useRef(false);
  const {width}=useWindowDimensions();
  const compact=section==='COMPLAINTS';
  const Panel=compact?DetailPanel:CasePanel;
  const columns=compact&&width>=1100;
  const [shippingDraft,setShippingDraft]=useState(emptyShippingConclusion);
  const state=useCaseData(section==='REFUNDS'?`/admin/marketplace-finance/returns/${record.id}`:null,readCase,revision);
  const complaint=useCaseData(section==='COMPLAINTS'?`/admin/marketplace-finance/complaints/${record.id}`:null,readComplaint,revision);
  const shipping=useCaseData(`/admin/marketplace-finance/shipping-conclusions/${section==='COMPLAINTS'?'COMPLAINT':'REFUND'}/${record.id}`,readShippingConclusion,revision);
  const shippingFinal=shipping.data&&!['UNDETERMINED','CARRIER_INCIDENT'].includes(shipping.data.cause);
  const c=state.data;
  const unallocated=c?.mode==='UNALLOCATED_PAYMENT';
  const restock=restockChoice?.id===record.id?restockChoice.value:c?.restockReturnedItems??false;
  const options=section==='COMPLAINTS'&&!['RESOLVED','REJECTED'].includes(record.status)?[
    {key:'AWAITING_EVIDENCE',label:'Yêu cầu bổ sung minh chứng'},{key:'REFUND_ONLY',label:'Chấp nhận hoàn tiền'},
    {key:'RETURN_REFUND',label:'Yêu cầu trả hàng rồi hoàn tiền'},{key:'NO_REFUND',label:'Kết luận không hoàn tiền'},{key:'REJECTED',label:'Không chấp nhận khiếu nại'},
  ]:section==='REFUNDS'&&c?.mode==='UNALLOCATED_PAYMENT'&&c.status==='PENDING'?[
    {key:'APPROVE_FINANCIAL',label:'Duyệt hoàn tiền chưa phân bổ vào ví'},{key:'REQUEST_EVIDENCE',label:'Yêu cầu bổ sung chứng cứ đối soát'},
  ]:section==='REFUNDS'&&c?.mode==='UNALLOCATED_PAYMENT'&&c.status==='APPROVED'?[{key:'COMPLETE_WALLET',label:'Xác nhận hoàn vào ví người dùng'}]:section==='REFUNDS'&&c&&c.status==='PENDING'&&c.returnStage!=='CANCEL_PENDING'?[
    {key:'ACCEPT_RETURN',label:'Chấp nhận và yêu cầu gửi trả hàng'},{key:'REFUND_ONLY',label:'Chấp nhận chỉ hoàn tiền'},
    {key:'REJECT',label:'Không chấp nhận yêu cầu'},{key:'REQUEST_EVIDENCE',label:'Yêu cầu bổ sung minh chứng'},
    ...(c.returnReceivedAt?[{key:'APPROVE_FINANCIAL',label:'Duyệt hoàn tiền sau khi đã nhận hàng'}]:[]),
  ]:section==='REFUNDS'&&c?.status==='APPROVED'&&c.returnReceivedAt?[{key:'SAVE_RESTOCK',label:'Cập nhật lựa chọn nhập lại kho trước khi hoàn tiền'}]:[];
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
      else if(selected==='COMPLETE_WALLET')await api.request(`/admin/refunds/${record.id}/complete-wallet`,'POST',{reason:reason.trim()});
      else if(['APPROVE_FINANCIAL','SAVE_RESTOCK'].includes(selected))await api.request(`/admin/refunds/${record.id}/status`,'PUT',{status:'APPROVED',providerRefundCode:'',restockReturnedItems:restock&&!!c?.returnReceivedAt,reason:reason.trim()});
      else await api.request(`/admin/marketplace-finance/returns/${record.id}/decision`,'PUT',{decision:selected,reason:reason.trim(),evidence:[],shippingConclusion});
      onSaved();onBack();
    }catch(e){setError(e instanceof Error?e.message:'Chưa lưu được kết quả xử lý.');}finally{lock.current=false;setSaving(false);}
  };
  return <View style={{gap:compact?12:16}}>
    {compact?<View style={[s.between,{alignItems:'flex-start'}]}><View style={{flexDirection:'row',alignItems:'flex-start',gap:10,flex:1,minWidth:0}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại khiếu nại" onPress={onBack} style={({pressed})=>({width:34,height:34,alignItems:'center',justifyContent:'center',borderRadius:6,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,opacity:pressed?.7:1})}><ArrowLeft size={18} color={colors.text}/></Pressable>
      <View style={{flex:1,minWidth:0,gap:3}}><Text role="heading" aria-level={1} style={{fontSize:21,lineHeight:27,fontWeight:'700',color:colors.text}}>{compact?'Chi tiết khiếu nại':`Chi tiết ${record.code}`}</Text>{compact&&<Text selectable style={s.body}>ID: {record.code}</Text>}</View>
    </View><Badge status={record.status}/></View>:<View style={s.between}><Action title="Quay lại khiếu nại" onPress={onBack}/><Text role="heading" aria-level={1} style={{fontSize:21,fontWeight:'700',color:colors.text}}>Chi tiết {record.code}</Text><Badge status={record.status}/></View>}
    <View style={{flexDirection:columns?'row':'column',alignItems:'flex-start',gap:12}}>
    <View style={{flex:columns?1:undefined,width:columns?undefined:'100%',minWidth:0,gap:compact?8:16}}>
    {compact?<ComplaintRequest record={record} detail={complaint.data}/>:<Panel title="Thông tin yêu cầu"><Text style={s.body}>{record.storeName||'Khách hàng'} · {money(record.amount)} · {time(record.createdAt)}</Text><Text selectable style={s.body}>{record.reason}</Text></Panel>}
    <RequestState loading={state.loading||complaint.loading} error={state.error||complaint.error} onRetry={onSaved}/>
    {c?.bankReceipt&&<Panel title="Tiền ngân hàng đã xác minh"><Text selectable style={s.body}>{c.bankReceipt.provider} · {c.bankReceipt.bankReference}</Text><Text style={s.body}>Tiền thực nhận: {money(c.bankReceipt.amount)} · Khoản đang xử lý: {money(c.amount)}</Text><Text style={s.small}>Ngân hàng ghi nhận {time(c.bankReceipt.bankOccurredAt)} · Ghi sổ {time(c.bankReceipt.postedAt)}</Text><Text style={s.small}>Chỉ hoàn phần chưa phân bổ. Hoàn vào ví không ghi lại thanh toán đơn, doanh thu hay tồn kho.</Text></Panel>}
    {section==='COMPLAINTS'&&!complaint.data?.complaint.refundId&&['REFUND_ONLY','RETURN_REFUND'].includes(selected)&&<Text style={s.body}>Kết luận này tạo yêu cầu hoàn toàn bộ phần tiền hàng còn có thể hoàn. Cần đối chiếu phạm vi và bằng chứng trước khi xác nhận.</Text>}
    {(c&&!['COMPLETED','REJECTED'].includes(c.status)||complaint.data?.complaint.refundId&&!['RESOLVED','REJECTED'].includes(record.status))&&<Panel title="Trao đổi hồ sơ"><CaseThreadReply buyerOnly={unallocated} refundId={c?.id??complaint.data!.complaint.refundId!} onSaved={onSaved}/></Panel>}
    {/* Preserved after-sales evidence, returned shipment and case history. */}
    {c&&<><Panel title={unallocated?"Yêu cầu hoàn tiền chưa phân bổ":"Yêu cầu và tiến trình trả hàng"}><View style={s.row}><Badge status={c.returnStage}/><Text style={s.body}>{caseLabels[c.mode]??c.mode}</Text></View><Text selectable style={s.body}>{c.reason}</Text>{c.responseDueAt&&<Text style={s.small}>Hạn xử lý bước hiện tại: {time(c.responseDueAt)}.</Text>}{!!c.shopResponse&&<Text style={s.body}>Shop: {c.shopResponse}</Text>}{c.items.map(i=><View key={i.orderItemId} style={s.between}><Text style={[s.body,{flex:1}]}>{i.productName} · {i.sku} · SL {i.quantity}</Text><Text style={s.body}>{money(i.amount)}</Text></View>)}{!!c.returnTrackingCode&&<Text selectable style={s.body}>Vận đơn trả: {c.returnCarrier} · {c.returnTrackingCode}</Text>}{c.returnReceivedAt&&<Text style={s.small}>Shop nhận lại lúc {time(c.returnReceivedAt)}. Việc nhận lại hàng chưa xác nhận hoàn tiền.</Text>}
      {c.shipments?.map(shipment=><View key={shipment.id} style={{gap:4}}><Text selectable style={s.body}>Vận đơn lần {shipment.attemptNumber}: {shipment.carrier} · {shipment.trackingCode||'Chờ cấp mã'} · {caseLabels[shipment.status]??shipment.status}</Text>{!!shipment.failureReason&&<Text style={s.small}>{shipment.failureReason}</Text>}</View>)}<View style={s.row}>{c.evidence.map((url,i)=><Pressable key={url} accessibilityRole="button" accessibilityLabel={`Xem minh chứng ${i+1}`} onPress={()=>{if(/\/video\/upload\/|\.(mp4|webm)(\?|$)/i.test(url))void Linking.openURL(url);else setImage(url);}} style={{borderWidth:1,borderColor:colors.border,borderRadius:8,overflow:'hidden'}}>{/\/video\/upload\/|\.(mp4|webm)(\?|$)/i.test(url)?<Text style={s.body}>▶ Video</Text>:<Image source={{uri:url}} style={{width:90,height:90}} resizeMode="contain"/>}<Text style={[s.small,{padding:6}]}>Minh chứng {i+1}</Text></Pressable>)}</View></Panel><Panel title="Lịch sử xử lý">{c.history.length?c.history.map(e=><View key={e.id} style={{gap:4,paddingBottom:10,borderBottomWidth:1,borderColor:colors.border}}><Text style={s.small}>{time(e.createdAt)} · {e.actorName||'Hệ thống'} · {caseLabels[e.action]??e.action}</Text><Text selectable style={s.body}>{e.reason}</Text>{e.evidence?.map((url,i)=><Action key={url} title={`Xem bằng chứng ${i+1}`} onPress={()=>void Linking.openURL(url)}/>)}</View>):<Text style={s.small}>Chưa có lịch sử theo quy trình mới.</Text>}</Panel></>}
    {complaint.data&&<ComplaintContent detail={complaint.data} onEvidence={url=>{if(/\/video\/upload\/|\.(mp4|webm)(\?|$)/i.test(url))void Linking.openURL(url);else setImage(url);}}/>}
    </View>
    <View style={{width:columns?340:'100%',minWidth:0,gap:10}}>


    {!!options.length&&<Panel title="Kết quả xử lý">{compact&&<Text style={[s.body,{fontWeight:'600'}]}>Phương án xử lý <Text style={{color:colors.primary}}>*</Text></Text>}<StoreSelect accessibilityLabel="Phương án xử lý" label={compact?'':'Phương án'} value={selected} options={options} onChange={setAction}/>{compact&&<Text style={[s.body,{fontWeight:'600',marginTop:4}]}>Nội dung xử lý <Text style={{color:colors.primary}}>*</Text></Text>}<TextInput accessibilityLabel="Lý do xử lý khiếu nại" value={reason} onChangeText={setReason} multiline editable={!saving} maxLength={2000} placeholder="Nêu kết quả kiểm tra, trách nhiệm và căn cứ…" style={[s.input,{minHeight:90,textAlignVertical:'top',paddingVertical:8}]}/>{compact&&<><Text style={[s.small,{textAlign:'right'}]}>{reason.length}/2000</Text><View style={{flexDirection:'row',gap:6,alignItems:'flex-start',marginBottom:6}}><Info size={14} color={colors.muted} aria-hidden/><Text style={[s.small,{flex:1}]}>Nêu rõ lý do, yêu cầu bổ sung (nếu có) và hướng xử lý tiếp theo.</Text></View></>}
      {inlineShipping&&<><RequestState loading={shipping.loading} error={shipping.error} onRetry={onSaved}/>{shippingFinal?<Text style={s.body}>Giữ kết luận phí đã xác nhận: {shippingConclusionChoices.find(c=>c.key===shipping.data?.cause)?.label??shipping.data?.cause}</Text>:!shipping.loading&&!shipping.error&&<ShippingConclusionFields value={shippingDraft} onChange={setShippingDraft} disabled={saving}/>}</>}
      {['APPROVE_FINANCIAL','SAVE_RESTOCK'].includes(selected)&&!!c?.returnReceivedAt&&<Pressable accessibilityRole="checkbox" accessibilityState={{checked:restock}} onPress={()=>setRestock({id:record.id,value:!restock})}><Text style={s.body}>{restock?'☑':'☐'} Nhập lại kho cho hàng đã nhận trả</Text></Pressable>}
      <Action title={saving?'Đang lưu…':'Xác nhận kết quả'} primary disabled={saving} onPress={()=>void submit()}/>
    </Panel>}
    {!inlineShipping&&(section==='COMPLAINTS'&&record.status==='RESOLVED'||section==='REFUNDS'&&c&&c.mode!=='UNALLOCATED_PAYMENT'&&(c.status==='APPROVED'||c.status==='COMPLETED'||['WAITING_RETURN','IN_TRANSIT','INSPECTING'].includes(c.returnStage)))&&<ShippingConclusionPanel caseType={section==='COMPLAINTS'?'COMPLAINT':'REFUND'} caseId={record.id} onSaved={onSaved}/>}
    {!!error&&<Text role="alert" style={s.error}>{error}</Text>}
    </View></View>
    {image&&<SupportImageViewer file={{name:'Minh chứng yêu cầu trả hàng',url:image,image:true}} onClose={()=>setImage(null)}/>}
  </View>;
}
