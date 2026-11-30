import { createElement,useRef,useState } from 'react';
import { Image,Platform,Pressable,Text,TextInput,View } from 'react-native';
import { carrierPaymentLines,financeLabels,financeQuery,readFinancePage } from '../../features/finance';
import { codActions,readCodDetail,readFeePayment } from '../../features/carrier-cod';
import { useFinance } from '../../features/useFinance';
import { money,vietnamToday,type DateRange } from '../../features/dashboard';
import { api } from '../../services/api';
import { StoreDialog,StoreSelect } from '../stores/StoreControls';
import { Action,Badge,Panel,RequestState,s,time } from './FinanceUI';

const base='/admin/marketplace-finance';
type Proof={fileName:string;contentType:string;content:string};
type Line={id:string;code:string;amount:string;remaining:number};
function Field({label,value,onChange,disabled=false,grow=false}:{label:string;value:string;onChange:(v:string)=>void;disabled?:boolean;grow?:boolean}) {
  return <View style={grow?s.field:{gap:7}}><Text style={s.body}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChange} editable={!disabled} maxLength={2000} style={s.input}/></View>;
}
function PaymentProof({value,onChange,disabled,onError}:{value:Proof|null;onChange:(proof:Proof)=>void;disabled:boolean;onError:(message:string)=>void}) {
  const input=useRef<HTMLInputElement>(null);
  const select=(file:File|undefined)=>{
    if(!file)return;
    if(file.size>5*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type)){onError('Chọn ảnh PNG, JPEG hoặc WebP tối đa 5 MB.');return;}
    const reader=new FileReader();reader.onload=()=>onChange({fileName:file.name,contentType:file.type,content:String(reader.result).split(',')[1]});reader.onerror=()=>onError('Không đọc được ảnh chứng từ.');reader.readAsDataURL(file);
  };
  return <View style={{gap:10}}><Text style={s.body}>Ảnh chứng từ đã thanh toán phí *</Text>{Platform.OS==='web'&&<input ref={input} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Ảnh thanh toán phí GHN" disabled={disabled} onChange={e=>select(e.target.files?.[0])}/>}{value&&<><Text style={s.small}>{value.fileName}</Text><Image source={{uri:`data:${value.contentType};base64,${value.content}`}} accessibilityLabel="Xem trước ảnh thanh toán phí" resizeMode="contain" style={{width:'100%',height:180}}/></>}</View>;
}

export function CarrierPaymentCreate({kind,range,onClose,onSaved}:{kind:'COD'|'FEE';range:DateRange;onClose:()=>void;onSaved:(id:string)=>void}) {
  const cod=kind==='COD',today=vietnamToday(),to=range.to>today?today:range.to;
  const [search,setSearch]=useState(''),[page,setPage]=useState(1),[retry,setRetry]=useState(0),[lines,setLines]=useState<Line[]>([]),[amount,setAmount]=useState(''),[reference,setReference]=useState(''),[reason,setReason]=useState('');
  const [at,setAt]=useState(()=>new Date(Date.now()+7*3600000).toISOString().slice(0,16)),[proof,setProof]=useState<Proof|null>(null),[verified,setVerified]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const id=useRef(crypto.randomUUID()),lock=useRef(false);
  const records=useFinance(`${base}/records/${cod?'COD_SHIPMENTS':'CARRIER_FEES'}?${financeQuery({...range,to},page,search)}`,readFinancePage,retry);
  const remaining=(r:{amount:number;feeAmount:number;secondaryAmount:number})=>cod?r.secondaryAmount:r.amount-r.feeAmount;
  const sum=lines.reduce((n,l)=>n+(Number(l.amount)||0),0);
  const save=async()=>{
    if(lock.current)return;setError('');
    try{
      const allocations=carrierPaymentLines(lines,amount);
      if(allocations.some(l=>l.amount>lines.find(row=>row.id===l.id)!.remaining))throw new Error('Số tiền phân bổ vượt số còn phải đối soát.');
      if(!reference.trim()||reference.trim().length>150||reason.trim().length<5)throw new Error('Nhập mã giao dịch ngân hàng và nội dung đối soát ít nhất 5 ký tự.');
      const actualAt=at+':00+07:00';if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at)||!Number.isFinite(Date.parse(actualAt))||Date.parse(actualAt)>Date.now()+300000)throw new Error('Ngày giờ giao dịch thực tế không hợp lệ.');
      if(!verified)throw new Error('Cần xác nhận đã kiểm tra giao dịch ngân hàng.');
      if(!cod&&!proof)throw new Error('Đính kèm ảnh chứng từ đã thanh toán phí GHN.');
      lock.current=true;setBusy(true);
      const common={id:id.current,from:range.from,to,amount:Number(amount),bankReference:reference.trim()};
      const body=cod?{...common,receivedAt:actualAt,bankCreditVerified:true,note:reason.trim(),allocations:allocations.map(l=>({shipmentId:l.id,codAmount:l.amount}))}:{...common,paidAt:actualAt,bankPaymentVerified:true,reason:reason.trim(),evidence:proof,allocations:allocations.map(l=>({chargeId:l.id,amount:l.amount}))};
      const result=await api.request(`${base}/${cod?'cod-receipts':'carrier-fee-payments'}`,'POST',body) as {id:string};
      if(!result?.id)throw new Error('Chưa đọc được mã chứng từ đã ghi nhận.');onSaved(result.id);
    }catch(e){setError(e instanceof Error?e.message:'Chưa ghi nhận được giao dịch.');}finally{lock.current=false;setBusy(false);}
  };
  return <StoreDialog visible title={cod?'Ghi nhận COD đã nhận từ GHN':'Xác nhận đã thanh toán phí GHN'} onClose={()=>{if(!busy)onClose();}}><View style={{gap:16}}>
    <Text style={s.muted}>{cod?'Ghi nhận tiền thực vào tài khoản đã đăng ký trong hợp đồng GHN. Không tạo QR và không trừ phí vận chuyển.':'Chỉ ghi nhận sau khi đã chuyển khoản cho GHN. Ảnh chứng từ được lưu cùng số tiền, ngày thanh toán và người xác nhận.'}</Text>
    <Text style={s.small}>Kỳ đối soát: {range.from} → {to}. Có thể chọn khoản còn nợ chuyển từ kỳ trước.</Text>
    <Field label={cod?'Tìm vận đơn COD':'Tìm khoản phí GHN'} value={search} disabled={busy} onChange={v=>{setSearch(v);setPage(1);}}/>
    <RequestState loading={records.loading} error={records.error} onRetry={()=>setRetry(v=>v+1)}/>
    <StoreSelect label={cod?'Thêm vận đơn COD còn phải thu':'Thêm phí còn phải trả GHN'} value="" options={[{key:'',label:'Chọn khoản cần phân bổ'},...(records.data?.items??[]).filter(r=>!lines.some(l=>l.id===r.id)&&remaining(r)>0).map(r=>({key:r.id,label:`${r.code} · ${cod?'COD':financeLabels[r.type]??r.type} · còn ${money(remaining(r))}`}))]} onChange={key=>{if(busy)return;const r=records.data?.items.find(row=>row.id===key);if(r)setLines(v=>[...v,{id:r.id,code:r.code,remaining:remaining(r),amount:String(remaining(r))}]);}}/>
    {records.data&&<View style={s.row}><Action title="Trang trước" disabled={busy||page<=1} onPress={()=>setPage(v=>v-1)}/><Text style={s.small}>Trang {page}</Text><Action title="Trang sau" disabled={busy||page*records.data.pageSize>=records.data.totalItems} onPress={()=>setPage(v=>v+1)}/></View>}
    {lines.map(l=><View key={l.id} style={[s.row,{alignItems:'flex-end'}]}><Field grow label={`${l.code} · còn ${money(l.remaining)}`} value={l.amount} disabled={busy} onChange={value=>setLines(rows=>rows.map(row=>row.id===l.id?{...row,amount:value}:row))}/><Action title="Bỏ" disabled={busy} onPress={()=>setLines(v=>v.filter(row=>row.id!==l.id))}/></View>)}
    <View style={s.between}><Text style={s.body}>Tổng phân bổ: {money(sum)}</Text><Action title="Dùng tổng phân bổ" disabled={busy||!lines.length} onPress={()=>setAmount(String(sum))}/></View>
    <Field label={cod?'Số tiền COD thực nhận (VND)':'Số tiền phí đã thanh toán (VND)'} value={amount} onChange={setAmount} disabled={busy}/>
    <Field label="Mã giao dịch ngân hàng" value={reference} onChange={setReference} disabled={busy}/>
    <View style={{gap:6}}><Text style={s.body}>{cod?'Ngày giờ thực nhận COD':'Ngày giờ thực trả phí'} · giờ Việt Nam</Text>{Platform.OS==='web'?createElement('input',{type:'datetime-local','aria-label':cod?'Ngày giờ thực nhận COD':'Ngày giờ thực trả phí',value:at,disabled:busy,onChange:(e:React.ChangeEvent<HTMLInputElement>)=>setAt(e.target.value),style:{minHeight:42,padding:10,border:'1px solid #DDD',borderRadius:6,fontFamily:'inherit'}}):<TextInput value={at} onChangeText={setAt} editable={!busy} style={s.input}/>}</View>
    <Field label="Nội dung đối soát" value={reason} onChange={setReason} disabled={busy}/>
    {!cod&&<PaymentProof value={proof} onChange={setProof} disabled={busy} onError={setError}/>}
    <Pressable accessibilityRole="checkbox" disabled={busy} accessibilityState={{checked:verified,disabled:busy}} onPress={()=>setVerified(v=>!v)}><Text style={s.body}>{verified?'☑':'☐'} {cod?'Tôi đã kiểm tra tiền COD thực vào tài khoản sàn.':'Tôi đã kiểm tra giao dịch chuyển phí GHN thành công và ảnh chứng từ khớp.'}</Text></Pressable>
    {!!error&&<Text role="alert" style={s.error}>{error}</Text>}<Action title={busy?'Đang ghi nhận…':cod?'Xác nhận đã nhận COD':'Xác nhận đã thanh toán phí'} primary disabled={busy||!verified||!lines.length||(!cod&&!proof)} onPress={()=>void save()}/>
  </View></StoreDialog>;
}

export function CarrierPaymentDetail({kind,id,revision,onBack,onSaved}:{kind:'COD'|'FEE';id:string;revision:number;onBack:()=>void;onSaved:()=>void}) {
  return kind==='COD'?<CodReceiptDetail id={id} revision={revision} onBack={onBack} onSaved={onSaved}/>:<FeeReceiptDetail id={id} revision={revision} onBack={onBack}/>;
}
function CodReceiptDetail({id,revision,onBack,onSaved}:{id:string;revision:number;onBack:()=>void;onSaved:()=>void}) {
  const state=useFinance(`${base}/cod-transfers/${id}`,readCodDetail,revision),d=state.data;
  const [reason,setReason]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[proof,setProof]=useState<string|null>(null);const lock=useRef(false);
  const cancel=async()=>{if(!d||lock.current)return;setError('');if(reason.trim().length<5){setError('Nhập lý do hủy ít nhất 5 ký tự.');return;}lock.current=true;setBusy(true);try{await api.request(`${base}/cod-transfers/${id}/cancel`,'POST',{reason:reason.trim(),expectedRevision:d.revision});onSaved();}catch(e){setError(e instanceof Error?e.message:'Chưa hủy được yêu cầu cũ.');}finally{lock.current=false;setBusy(false);}};
  const view=async(evidenceId:string)=>{try{const p=await api.request(`${base}/cod-transfers/${id}/evidence/${evidenceId}`) as Proof;setProof(`data:${p.contentType};base64,${p.content}`);onSaved();}catch(e){setError(e instanceof Error?e.message:'Chưa tải được chứng từ.');}};
  return <View style={{gap:16}}><Action title="Quay lại đối soát" onPress={onBack}/><RequestState loading={state.loading} error={state.error} onRetry={onSaved}/>{d&&<>
    <Panel title={`COD thực nhận · ${d.code}`} action={<Badge status={d.status}/>}><Text style={s.body}>Kỳ đối soát: {d.from} → {d.to}</Text><Text style={s.code}>Số tiền: {money(d.amount)}</Text><Text selectable style={s.body}>Mã ngân hàng: {d.bankReference||'Chưa ghi nhận'}</Text><Text style={s.body}>Ngày thực nhận: {d.receivedAt?time(d.receivedAt):'Chưa xác nhận nhận tiền'}</Text><Text style={s.muted}>{d.note}</Text><Text style={s.small}>COD nhận đủ theo phân bổ. Phí GHN được thanh toán riêng.</Text>{d.lines.map(l=><View key={l.shipmentId} style={s.between}><Text style={s.body}>{l.trackingCode} · {l.orderCode}</Text><Text style={s.body}>{money(l.codAmount)}</Text></View>)}</Panel>
    {d.status==='PENDING'&&<Panel title="Yêu cầu trước đây chưa ghi nhận tiền"><Text style={s.muted}>Hủy yêu cầu cũ để giải phóng vận đơn, sau đó ghi nhận COD thực nhận theo quy trình hiện tại.</Text><Field label="Lý do hủy yêu cầu cũ" value={reason} onChange={setReason} disabled={busy}/><Action title="Hủy yêu cầu cũ" disabled={busy} onPress={()=>void cancel()}/></Panel>}
    {!!d.evidence.length&&<Panel title="Chứng từ đã lưu">{d.evidence.map(e=><Action key={e.id} title={`Xem ${e.fileName}`} onPress={()=>void view(e.id)}/>)}{proof&&<Image source={{uri:proof}} resizeMode="contain" style={{width:'100%',height:380}}/>}</Panel>}
    <Panel title="Lịch sử thao tác">{d.history.map(h=><View key={h.id} style={{gap:4,paddingBottom:12}}><Text style={s.code}>{codActions[h.action]??h.action}</Text><Text style={s.small}>{time(h.createdAt)} · {h.actorName} · {h.actorAccountId}</Text><Text style={s.body}>{h.reason}</Text></View>)}</Panel>
  </>}{!!error&&<Text role="alert" style={s.error}>{error}</Text>}</View>;
}
function FeeReceiptDetail({id,revision,onBack}:{id:string;revision:number;onBack:()=>void}) {
  const [retry,setRetry]=useState(0),[proof,setProof]=useState<string|null>(null),[error,setError]=useState('');
  const state=useFinance(`${base}/carrier-fee-payments/${id}`,readFeePayment,revision+retry),d=state.data;
  const view=async()=>{try{const p=await api.request(`${base}/carrier-fee-payments/${id}/evidence`) as Proof;if(!['image/png','image/jpeg','image/webp'].includes(p.contentType)||typeof p.content!=='string')throw new Error('Chứng từ không hợp lệ.');setProof(`data:${p.contentType};base64,${p.content}`);}catch(e){setError(e instanceof Error?e.message:'Chưa tải được ảnh.');}};
  return <View style={{gap:16}}><Action title="Quay lại đối soát" onPress={onBack}/><RequestState loading={state.loading} error={state.error} onRetry={()=>setRetry(v=>v+1)}/>{d&&<>
    <Panel title="Chứng từ đã thanh toán phí GHN" action={<Badge status="PAID"/>}><Text style={s.body}>Kỳ: {d.from} → {d.to}</Text><Text style={s.code}>{money(d.amount)}</Text><Text selectable style={s.body}>Mã ngân hàng: {d.bankReference}</Text><Text style={s.body}>Ngày thực trả: {time(d.paidAt)}</Text><Text style={s.body}>{d.reason}</Text>{d.lines.map(l=><View key={l.chargeId} style={s.between}><Text style={s.body}>{l.trackingCode} · {financeLabels[l.kind]??l.kind}</Text><Text style={s.body}>{money(l.amount)}</Text></View>)}</Panel>
    <Panel title="Ảnh thanh toán"><Action title={`Xem ${d.fileName}`} onPress={()=>void view()}/>{proof&&<Image accessibilityLabel="Ảnh chứng từ phí GHN đã thanh toán" source={{uri:proof}} resizeMode="contain" style={{width:'100%',height:380}}/>}</Panel>
    <Panel title="Lịch sử xác nhận"><Text style={s.body}>Xác nhận đã thanh toán: {time(d.createdAt)}</Text><Text selectable style={s.body}>{d.actorName} · {d.actorAccountId}</Text><Text style={s.small}>Chứng từ đã ghi nhận được giữ nguyên. Lượt xem ảnh được lưu nhật ký.</Text></Panel>
  </>}{!!error&&<Text role="alert" style={s.error}>{error}</Text>}</View>;
}
