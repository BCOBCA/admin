import { createElement, useRef, useState } from 'react';
import { Image, Platform, Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { Landmark } from 'lucide-react-native';
import { SettingsCard,SettingsField,SettingsSave,SettingsStatus,settingsStyles as f } from './FinanceSettingsUI';
import { codActions,codQrSvg,qrMatrix,readCarrierBank,readCarrierPeriod,readCodDetail,type CarrierBank,type CodDetail } from '../../features/carrier-cod';
import { financeQuery,parseMoneyInput,readFinancePage } from '../../features/finance';
import { money,type DateRange } from '../../features/dashboard';
import { useFinance } from '../../features/useFinance';
import { api } from '../../services/api';
import { StoreDialog,StoreSelect } from '../stores/StoreControls';
import { Action,Badge,Panel,RequestState,s,time } from './FinanceUI';

const base='/admin/marketplace-finance';
const text=(label:string,value:string,set:(v:string)=>void,disabled=false)=><View style={s.field}><Text style={s.body}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={set} editable={!disabled} maxLength={2000} style={s.input}/></View>;

export function CarrierPeriodPanel({range,revision,storeId,method}:{range:DateRange;revision:number;storeId?:string;method?:string}) {
  const [retry,setRetry]=useState(0),state=useFinance(`${base}/carrier-period?${financeQuery(range,1,'','ALL',storeId,{paymentMethod:method==='ALL'?undefined:method})}`,readCarrierPeriod,revision+retry),p=state.data;
  const row=(label:string,value:number)=><View style={s.between}><Text style={s.body}>{label}</Text><Text style={s.code}>{money(value)}</Text></View>;
  return <Panel title={`Công nợ GHN · ${range.from} → ${range.to}`}><RequestState loading={state.loading} error={state.error} onRetry={()=>setRetry(v=>v+1)}/>{p&&<View style={[s.row,{alignItems:'stretch',gap:24}]}><View style={{flex:1,minWidth:230,gap:10}}><Text style={s.panelTitle}>COD GHN đang giữ hộ</Text>{row('Còn phải thu đầu kỳ',p.openingCod)}{row('GHN thu thêm trong kỳ',p.collectedCod)}{row('Sàn thực nhận trong kỳ',p.receivedCod)}{p.legacyCodOffset!==0&&row('Cấn trừ theo lịch sử cũ',p.legacyCodOffset)}{row('Còn phải thu cuối kỳ',p.closingCod)}</View><View style={{flex:1,minWidth:230,gap:10}}><Text style={s.panelTitle}>Phí sàn còn phải trả GHN</Text>{row('Chưa trả đầu kỳ',p.openingFees)}{row('Phí phát sinh trong kỳ',p.chargedFees)}{row('Đã chuyển trả GHN trong kỳ',p.paidFees)}{p.legacyFeeOffset!==0&&row('Cấn trừ theo lịch sử cũ',p.legacyFeeOffset)}{row('Còn phải trả cuối kỳ',p.closingFees)}</View></View>}<Text style={s.small}>COD chuyển đủ về sàn. Phí GHN được thanh toán riêng. Khoản chưa thu/chưa trả được chuyển sang kỳ sau.</Text></Panel>;
}
export function CarrierBankPanel({revision,onSaved,onRetry}:{revision:number;onSaved:()=>void;onRetry?:()=>void}) {
  const state=useFinance(`${base}/carrier-bank-account`,readCarrierBank,revision);
  return state.data?<BankForm key={state.data.revision} bank={state.data} onSaved={onSaved}/>:<SettingsCard title="Tài khoản nhận COD" description="Tài khoản ngân hàng của sàn nhận tiền từ GHN." icon={<Landmark size={18} color="#DF403B"/>}><RequestState loading={state.loading} error={state.error} onRetry={onRetry??onSaved}/></SettingsCard>;
}
function BankForm({bank,onSaved}:{bank:CarrierBank;onSaved:()=>void}) {
  const [bin,setBin]=useState(bank.bankBin),[name,setName]=useState(bank.bankName),[number,setNumber]=useState(bank.accountNumber),[holder,setHolder]=useState(bank.accountHolder);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');const lock=useRef(false);
  const save=async()=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');try{
    if(!/^[0-9]{6}$/.test(bin)||!/^[0-9]{1,19}$/.test(number)||!name.trim()||!holder.trim())throw new Error('Nhập BIN 6 số, số tài khoản tối đa 19 số và tên chủ tài khoản.');
    await api.request(`${base}/carrier-bank-account`,'PUT',{bankBin:bin,bankName:name,accountNumber:number,accountHolder:holder,expectedRevision:bank.revision});onSaved();
  }catch(e){setError(e instanceof Error?e.message:'Chưa lưu được tài khoản.');}finally{lock.current=false;setBusy(false);}};
  const ready=!!(bank.accountNumber&&bank.bankBin&&bank.accountHolder);
  return <SettingsCard title="Tài khoản nhận COD" description="Thông tin nhận tiền chuyển khoản từ GHN." icon={<Landmark size={18} color="#DF403B"/>} badge={<SettingsStatus ready={ready} label={ready?'Đã thiết lập':'Chưa thiết lập'}/>} footer={<SettingsSave title="Lưu tài khoản" busy={busy} onPress={()=>void save()}/>}>
    <View style={f.row}><View style={{flexGrow:1,flexBasis:160,minWidth:0}}><SettingsField label="Ngân hàng" value={name} onChange={setName} disabled={busy}/></View><View style={{width:140}}><SettingsField label="BIN ngân hàng" value={bin} onChange={setBin} disabled={busy} numeric maxLength={6} hint="Mã ngân hàng 6 chữ số."/></View></View>
    <View style={f.divider}/><SettingsField label="Số tài khoản" value={number} onChange={setNumber} disabled={busy} numeric maxLength={19}/>
    <SettingsField label="Tên chủ tài khoản" value={holder} onChange={setHolder} disabled={busy}/>
    <View style={{padding:12,borderRadius:7,backgroundColor:'#F7F8FA',gap:5}}><Text style={f.sectionLabel}>Dùng để tạo QR nhận COD</Text><Text style={f.hint}>Kiểm tra đúng tài khoản của sàn trước khi lưu. Giao dịch đã tạo vẫn giữ thông tin nhận tiền ban đầu.</Text></View>
    {!!error&&<Text role="alert" style={f.error}>{error}</Text>}
  </SettingsCard>;
}
export function CarrierCodCreate({range,onClose,onCreated}:{range:DateRange;onClose:()=>void;onCreated:(id:string)=>void}) {
  const [search,setSearch]=useState(''),[page,setPage]=useState(1),[retry,setRetry]=useState(0);
  const bank=useFinance(`${base}/carrier-bank-account`,readCarrierBank,retry);
  const ships=useFinance(`${base}/records/COD_SHIPMENTS?${financeQuery(range,page,search)}`,readFinancePage,retry);
  const [lines,setLines]=useState<{id:string;code:string;amount:string}[]>([]),[amount,setAmount]=useState(''),[note,setNote]=useState('');
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);const lock=useRef(false),id=useRef(crypto.randomUUID());
  const save=async()=>{if(lock.current)return;setError('');try{
    if(!bank.data?.accountNumber)throw new Error('Cấu hình tài khoản nhận COD tại tab Cấu hình trước.');
    const allocations=lines.map(l=>({shipmentId:l.id,codAmount:parseMoneyInput(l.amount)})),total=parseMoneyInput(amount);
    if(!Number.isInteger(total)||total<=0||!allocations.length||allocations.some(l=>l.codAmount<=0)||allocations.reduce((sum,l)=>sum+l.codAmount,0)!==total)throw new Error('Số tiền yêu cầu phải là số nguyên đồng, bằng tổng phân bổ vận đơn.');
    if(note.trim().length<5)throw new Error('Nhập nội dung yêu cầu ít nhất 5 ký tự.');
    lock.current=true;setBusy(true);const result=await api.request(`${base}/cod-transfers`,'POST',{id:id.current,from:range.from,to:range.to,amount:total,allocations,note:note.trim(),bankRevision:bank.data.revision}) as {id:string};
    if(!result||typeof result.id!=='string')throw new Error('Chưa nhận được mã giao dịch.');onCreated(result.id);
  }catch(e){setError(e instanceof Error?e.message:'Chưa tạo được yêu cầu.');}finally{lock.current=false;setBusy(false);}};
  const sum=lines.reduce((n,l)=>n+(Number(l.amount)||0),0);
  return <StoreDialog visible title="Tạo giao dịch nhận COD từ GHN" onClose={()=>{if(!busy)onClose();}}><View style={{gap:14}}><Text style={s.body}>Kỳ đối soát: {range.from} → {range.to}. Tạo yêu cầu và QR chưa ghi nhận tiền về.</Text><RequestState loading={bank.loading||ships.loading} error={bank.error||ships.error} onRetry={()=>setRetry(v=>v+1)}/>{bank.data&&<Text selectable style={s.body}>Nhận tại: {bank.data.bankName||'Chưa cấu hình'} · {bank.data.accountNumber} · {bank.data.accountHolder}</Text>}
    {text('Tìm vận đơn thu COD trong kỳ',search,v=>{setSearch(v);setPage(1);},busy)}<StoreSelect label="Thêm vận đơn" value="" options={[{key:'',label:'Chọn vận đơn còn COD chưa phân bổ'},...(ships.data?.items??[]).filter(r=>!lines.some(l=>l.id===r.id)&&r.secondaryAmount>0).map(r=>({key:r.id,label:`${r.code} · còn ${money(r.secondaryAmount)}`}))]} onChange={key=>{const row=ships.data?.items.find(r=>r.id===key);if(row)setLines(v=>[...v,{id:key,code:row.code,amount:String(row.secondaryAmount)}]);}}/>
    {ships.data&&ships.data.totalItems>10&&<View style={s.row}><Action title="Trang vận đơn trước" disabled={page<=1||busy} onPress={()=>setPage(v=>v-1)}/><Text style={s.small}>Trang {page}</Text><Action title="Trang vận đơn sau" disabled={page*10>=ships.data.totalItems||busy} onPress={()=>setPage(v=>v+1)}/></View>}
    {lines.map(l=><View key={l.id} style={s.row}><Text style={[s.body,{flex:1}]}>{l.code}</Text><TextInput accessibilityLabel={`Số COD ${l.code}`} value={l.amount} editable={!busy} onChangeText={v=>setLines(rows=>rows.map(r=>r.id===l.id?{...r,amount:v}:r))} keyboardType="numeric" style={[s.input,{width:145}]}/><Action title={`Bỏ ${l.code}`} disabled={busy} onPress={()=>setLines(rows=>rows.filter(r=>r.id!==l.id))}/></View>)}<View style={s.between}><Text style={s.body}>Tổng phân bổ: {money(sum)}</Text><Action title="Dùng tổng phân bổ" disabled={busy} onPress={()=>setAmount(String(sum))}/></View>{text('Số tiền yêu cầu GHN chuyển (VND)',amount,setAmount,busy)}{text('Nội dung yêu cầu nhận COD',note,setNote,busy)}{!!error&&<Text role="alert" style={s.error}>{error}</Text>}<Action title={busy?'Đang tạo…':'Tạo giao dịch và mã QR'} primary disabled={busy||!bank.data?.accountNumber} onPress={()=>void save()}/></View></StoreDialog>;
}
export function CarrierCodDetail({id,revision,onBack,onSaved}:{id:string;revision:number;onBack:()=>void;onSaved:()=>void}) {
  const [local,setLocal]=useState(0),state=useFinance(`${base}/cod-transfers/${id}`,readCodDetail,revision+local);
  return <View style={{gap:16}}><Action title="Quay lại đối soát" onPress={onBack}/><RequestState loading={state.loading} error={state.error} onRetry={()=>setLocal(v=>v+1)}/>{state.data&&<CodForm key={state.data.revision} detail={state.data} onSaved={()=>{onSaved();setLocal(v=>v+1);}}/>}</View>;
}
function CodForm({detail:d,onSaved}:{detail:CodDetail;onSaved:()=>void}) {
  const [reason,setReason]=useState(''),[reference,setReference]=useState(''),[amount,setAmount]=useState(String(d.amount)),[receivedAt,setReceivedAt]=useState(()=>new Date(Date.now()+7*3600000).toISOString().slice(0,16));
  const [verified,setVerified]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[proof,setProof]=useState<string|null>(null),[file,setFile]=useState<{id:string;fileName:string;contentType:string;content:string}|null>(null);
  const lock=useRef(false),fileInput=useRef<HTMLInputElement>(null),qr=qrMatrix(d.qrPayload),pending=d.status==='PENDING';
  const perform=async(action:()=>Promise<void>)=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await action();onSaved();}catch(e){setError(e instanceof Error?e.message:'Chưa lưu được thao tác.');}finally{lock.current=false;setBusy(false);}};
  const exportQr=()=>perform(async()=>{
    if(Platform.OS!=='web')throw new Error('Mở admin trên trình duyệt để tải ảnh QR.');
    const svg=codQrSvg(d),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    try{
      const img=new window.Image();await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('Chưa tạo được ảnh QR.'));img.src=url;});
      const canvas=document.createElement('canvas');canvas.width=640;canvas.height=850;const context=canvas.getContext('2d');if(!context)throw new Error('Trình duyệt không hỗ trợ tải QR.');context.drawImage(img,0,0);
      const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Chưa tạo được ảnh QR.')),'image/png'));
      await api.request(`${base}/cod-transfers/${d.id}/export-qr`,'POST');
      const download=URL.createObjectURL(blob),link=document.createElement('a');link.href=download;link.download=`${d.code}.png`;link.click();setTimeout(()=>URL.revokeObjectURL(download),10000);
    }finally{URL.revokeObjectURL(url);}
  });
  const selectFile=(selected:File|undefined)=>{
    if(!selected)return;
    if(selected.size>5*1024*1024||!['image/png','image/jpeg','image/webp'].includes(selected.type)){setError('Chọn ảnh PNG, JPEG hoặc WebP tối đa 5 MB.');return;}
    const reader=new FileReader();reader.onload=()=>{const value=String(reader.result);setFile({id:crypto.randomUUID(),fileName:selected.name,contentType:selected.type,content:value.split(',')[1]});};
    reader.onerror=()=>setError('Không đọc được ảnh.');reader.readAsDataURL(selected);
  };
  const choose=()=>{if(Platform.OS==='web')fileInput.current?.click();else setError('Mở admin trên trình duyệt để chọn ảnh chứng từ.');};
  const upload=()=>perform(async()=>{if(!file||reason.trim().length<5)throw new Error('Chọn ảnh và nhập nội dung chứng từ ít nhất 5 ký tự.');await api.request(`${base}/cod-transfers/${d.id}/evidence`,'POST',{...file,reason:reason.trim(),expectedRevision:d.revision});});
  const confirm=()=>perform(async()=>{if(!verified||!d.evidence.length||reason.trim().length<5||!reference.trim()||parseMoneyInput(amount)!==d.amount||!Number.isFinite(Date.parse(receivedAt+':00+07:00')))throw new Error('Cần chứng từ, mã ngân hàng, thời điểm tiền vào, số tiền khớp và xác nhận kiểm tra ngân hàng.');await api.request(`${base}/cod-transfers/${d.id}/confirm`,'POST',{amount:parseMoneyInput(amount),bankReference:reference.trim(),receivedAt:receivedAt+':00+07:00',bankCreditVerified:verified,reason:reason.trim(),expectedRevision:d.revision});});
  const cancel=()=>perform(async()=>{if(reason.trim().length<5)throw new Error('Nhập lý do hủy ít nhất 5 ký tự.');await api.request(`${base}/cod-transfers/${d.id}/cancel`,'POST',{reason:reason.trim(),expectedRevision:d.revision});});
  const view=async(evidenceId:string)=>{setError('');try{const data=await api.request(`${base}/cod-transfers/${d.id}/evidence/${evidenceId}`) as {contentType:string;content:string};if(!data||!['image/png','image/jpeg','image/webp'].includes(data.contentType)||typeof data.content!=='string')throw new Error('Chứng từ không hợp lệ.');setProof(`data:${data.contentType};base64,${data.content}`);}catch(e){setError(e instanceof Error?e.message:'Không tải được ảnh.');}};
  return <View style={{gap:16}}><Panel title={`Nhận COD · ${d.code}`} action={<Badge status={d.status}/>}><Text selectable style={s.body}>Kỳ: {d.from} → {d.to} · Số tiền: {money(d.amount)}</Text><Text style={s.body}>{d.note}</Text>{pending?<><View style={[s.row,{alignItems:'center',gap:24}]}><Svg accessibilityLabel="Mã QR chuyển COD" width={240} height={240} viewBox={`0 0 ${qr.size} ${qr.size}`}><Rect width={qr.size} height={qr.size} fill="white"/><Path d={qr.path} fill="black"/></Svg><View style={{flex:1,minWidth:190,gap:10}}><Text selectable style={s.body}>{d.bank.bankName} · BIN {d.bank.bankBin}</Text><Text selectable style={s.code}>{d.bank.accountNumber}</Text><Text selectable style={s.body}>{d.bank.accountHolder}</Text><Text selectable style={s.code}>Nội dung chuyển: {d.code}</Text><Action title="Tải ảnh QR gửi GHN" disabled={busy} primary onPress={()=>void exportQr()}/></View></View><Text style={s.small}>QR đã chốt đúng tài khoản, số tiền và nội dung. Chưa ghi nhận tiền về cho đến khi xác nhận bên dưới.</Text></>:<Text style={s.body}>{d.status==='CONFIRMED'?`Đã nhận ${money(d.amount)} · Mã ngân hàng: ${d.bankReference} · ${d.receivedAt?time(d.receivedAt):''}`:'Đã hủy. Không ghi nhận tiền về.'}</Text>}
    {d.lines.map(l=><View key={l.shipmentId} style={s.between}><Text style={s.body}>{l.trackingCode} · {l.orderCode}</Text><Text style={s.body}>{money(l.codAmount)}</Text></View>)}</Panel>
    <Panel title="Chứng từ chuyển khoản"><Text style={s.small}>Ảnh do GHN cung cấp là chứng từ tham khảo. Nhân viên phải kiểm tra tiền thực vào tài khoản sàn trước khi xác nhận.</Text>{d.evidence.map(e=><View key={e.id} style={s.between}><Text style={s.body}>{e.fileName} · {time(e.createdAt)}</Text><Action title={`Xem ${e.fileName}`} disabled={busy} onPress={()=>void view(e.id)}/></View>)}{proof&&<><Image accessibilityLabel="Ảnh chứng từ chuyển khoản" source={{uri:proof}} resizeMode="contain" style={{width:'100%',height:380}}/><Action title="Đóng ảnh" onPress={()=>{setProof(null);onSaved();}}/></>}{pending&&<>{Platform.OS==='web'&&<input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Tệp ảnh chứng từ COD" disabled={busy} onChange={e=>selectFile(e.target.files?.[0])} style={{display:'none'}}/>}<Action title="Chọn ảnh chứng từ" disabled={busy||d.evidence.length>=10} onPress={choose}/>{file&&<><Text style={s.body}>{file.fileName}</Text><Image source={{uri:`data:${file.contentType};base64,${file.content}`}} style={{height:140,width:200}} resizeMode="contain"/></>}{text('Nội dung thao tác / lý do',reason,setReason,busy)}<Action title="Lưu chứng từ vào giao dịch" disabled={busy||!file} onPress={()=>void upload()}/></>}</Panel>
    {pending&&<Panel title="Xác nhận tiền thực về ngân hàng"><Text style={s.small}>Chọn ngày và giờ tiền vào tài khoản, theo giờ Việt Nam.</Text>{text('Số tiền thực nhận (VND)',amount,setAmount,busy)}{text('Mã giao dịch ngân hàng nhận COD',reference,setReference,busy)}{Platform.OS==='web'?createElement('input',{type:'datetime-local','aria-label':'Thời điểm tiền vào tài khoản',value:receivedAt,disabled:busy,onChange:(e:React.ChangeEvent<HTMLInputElement>)=>setReceivedAt(e.target.value),style:{minHeight:42,padding:10,border:'1px solid #DDD',borderRadius:6,fontFamily:'inherit'}}):text('Thời điểm tiền vào tài khoản',receivedAt,setReceivedAt,busy)}<Pressable accessibilityRole="checkbox" disabled={busy} accessibilityState={{checked:verified,disabled:busy}} onPress={()=>setVerified(v=>!v)}><Text style={s.body}>{verified?'☑':'☐'} Tôi đã kiểm tra ngân hàng: tiền đã vào đúng tài khoản, đúng số tiền và nội dung giao dịch.</Text></Pressable><View style={s.row}><Action title={busy?'Đang xử lý…':'Xác nhận đã nhận COD'} primary disabled={busy||!verified||!d.evidence.length} onPress={()=>void confirm()}/><Action title="Hủy yêu cầu nhận COD" disabled={busy} onPress={()=>void cancel()}/></View></Panel>}
    {!!error&&<Text role="alert" style={s.error}>{error}</Text>}<Panel title="Lịch sử thao tác">{d.history.map(h=><View key={h.id} style={{gap:4,borderBottomWidth:1,borderBottomColor:'#EEE',paddingBottom:10}}><Text style={s.code}>{codActions[h.action]??h.action}</Text><Text selectable style={s.small}>{time(h.createdAt)} · {h.actorName} · {h.actorAccountId}</Text><Text selectable style={s.body}>{h.reason}</Text></View>)}</Panel></View>;
}
