import { useState } from 'react';
import { Text,TextInput,View } from 'react-native';
import { shippingConclusionChoices,emptyShippingConclusion,shippingConclusionBody,readShippingConclusion,type ShippingConclusionDraft } from '../../features/shipping-conclusion';
import { useCaseData } from '../../features/useCaseData';
import { api } from '../../services/api';
import { StoreSelect } from '../stores/StoreControls';
import { Action,Panel,RequestState,s,time } from './CaseUI';

export function ShippingConclusionFields({value,onChange,disabled=false}:{value:ShippingConclusionDraft;onChange:(value:ShippingConclusionDraft)=>void;disabled?:boolean}){
  const field=(label:string,key:keyof ShippingConclusionDraft,placeholder?:string)=><View style={{gap:5}}><Text style={s.small}>{label}</Text><TextInput accessibilityLabel={label} editable={!disabled} value={value[key]} onChangeText={v=>onChange({...value,[key]:v})} placeholder={placeholder} style={s.input}/></View>;
  return <View style={{gap:10}}>
    <Text style={s.body}>Chọn nguyên nhân đã xác minh một lần. Hệ thống tự tính và phân bổ phí giao/hoàn thực tế; chưa thực hiện hoàn tiền hoặc thanh toán GHN.</Text>
    {!disabled?<StoreSelect label="Nguyên nhân chịu phí vận chuyển" value={value.cause} options={[...shippingConclusionChoices]} onChange={cause=>onChange({...value,cause})}/>:<Text style={s.body}>{shippingConclusionChoices.find(c=>c.key===value.cause)?.label}</Text>}
    {field('Chứng từ bổ sung (không bắt buộc)','evidence','Để trống để dùng hồ sơ này làm căn cứ')}
    {value.cause==='CUSTOMER_CHANGE_AFTER_DELIVERY'&&<>
      <Text style={s.small}>Chỉ phân bổ phí hoàn cho khách sau khi nhận lại hàng, chấp nhận hồ sơ và đủ bằng chứng chính sách đã công bố/thông báo. Phí giao ban đầu giữ theo voucher.</Text>
      {field('Phiên bản chính sách','version')}{field('Tham chiếu công bố chính sách','publication')}{field('Thời điểm công bố (giờ Việt Nam)','publishedAt','YYYY-MM-DDTHH:mm')}
      {field('Bằng chứng thông báo cho khách','disclosure')}{field('Thời điểm thông báo (giờ Việt Nam)','disclosedAt','YYYY-MM-DDTHH:mm')}
    </>}
    {value.cause==='SHOP_FAULT'&&<Text style={s.small}>Shop chịu phí liên quan; thiếu số dư được ghi công nợ. Phí ship khách đã trả sẽ được chuẩn bị hoàn đầy đủ để admin xử lý.</Text>}
    {value.cause==='PLATFORM_FAULT'&&<Text style={s.small}>Sàn chịu phí liên quan; phí ship khách đã trả được chuẩn bị hoàn đầy đủ để admin xử lý.</Text>}
    {['CUSTOMER_REFUSAL','CUSTOMER_UNREACHABLE','CUSTOMER_CHANGE_IN_TRANSIT'].includes(value.cause)&&<Text style={s.small}>Chỉ áp dụng khi giao thất bại trước khi khách nhận hàng. Sàn chịu phí giao và phí hoàn thực tế phát sinh; hệ thống không tạo phí hoàn từ báo giá.</Text>}
    {(value.cause==='UNDETERMINED'||value.cause==='CARRIER_INCIDENT')&&<Text style={s.small}>Giữ phí chờ xác định trách nhiệm; chưa tự khấu trừ. Bồi thường GHN xử lý theo từng hồ sơ/hợp đồng.</Text>}
  </View>;
}

export function ShippingConclusionPanel({caseType,caseId,onSaved}:{caseType:'COMPLAINT'|'REFUND';caseId:string;onSaved:()=>void}){
  const [revision,setRevision]=useState(0),[draft,setDraft]=useState(emptyShippingConclusion),[saving,setSaving]=useState(false),[error,setError]=useState('');
  const path=`/admin/marketplace-finance/shipping-conclusions/${caseType}/${caseId}`;
  const state=useCaseData(path,readShippingConclusion,revision);
  const conclusion=state.data;
  const final=conclusion&&!['UNDETERMINED','CARRIER_INCIDENT'].includes(conclusion.cause);
  async function save(){
    if(saving)return;setSaving(true);setError('');
    try{await api.request(path,'POST',shippingConclusionBody(draft,caseId));setRevision(v=>v+1);onSaved();}
    catch(e){setError(e instanceof Error?e.message:'Chưa xác nhận được kết luận. Hãy tải lại trước khi thử lại.');setRevision(v=>v+1);}
    finally{setSaving(false);}
  }
  return <Panel title="Kết luận trách nhiệm phí vận chuyển">
    <RequestState loading={state.loading} error={state.error} onRetry={()=>setRevision(v=>v+1)}/>
    {conclusion&&<View style={{gap:5}}><Text style={s.body}>Đã ghi nhận: {shippingConclusionChoices.find(c=>c.key===conclusion.cause)?.label??conclusion.cause}</Text><Text style={s.small}>{time(conclusion.concludedAt)} · {conclusion.evidenceReference}</Text><Text style={s.small}>Hệ thống tự phân bổ khi có phí thực tế và đủ điều kiện hồ sơ. Không cần nhập số tiền hoặc phân bổ lại từng vận đơn.</Text></View>}
    {!state.loading&&!state.error&&!final&&<><ShippingConclusionFields value={draft} onChange={setDraft} disabled={saving}/>{!!error&&<Text role="alert" style={s.error}>{error}</Text>}<Action title={saving?'Đang lưu…':'Lưu kết luận để tự phân bổ phí'} primary disabled={saving} onPress={()=>void save()}/></>}
  </Panel>;
}
