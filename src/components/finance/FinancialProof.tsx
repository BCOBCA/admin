import { useRef,useState } from 'react';
import { Image,Platform,Text,View } from 'react-native';
import { readFinancialProof,type FinancialProof } from '../../features/finance-banking';
import { api } from '../../services/api';
import { Action,s } from './FinanceUI';

export function FinancialProofInput({label,value,onChange,onError,disabled=false}:{label:string;value:FinancialProof|null;onChange:(value:FinancialProof)=>void;onError:(message:string)=>void;disabled?:boolean}){
  const input=useRef<HTMLInputElement>(null);
  const select=(file:File|undefined)=>{
    if(!file)return;
    if(file.size>5*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type)){onError('Chọn ảnh PNG, JPEG hoặc WebP tối đa 5 MB.');return;}
    const reader=new FileReader();reader.onload=()=>{onChange({fileName:file.name,contentType:file.type,content:String(reader.result).split(',')[1]});onError('');};reader.onerror=()=>onError('Không đọc được ảnh chứng từ.');reader.readAsDataURL(file);
  };
  return <View style={{gap:8}}><Text style={s.body}>{label}</Text>{Platform.OS==='web'&&<input ref={input} type="file" accept="image/png,image/jpeg,image/webp" aria-label={label} disabled={disabled} onChange={e=>select(e.target.files?.[0])}/>}
    {value&&<><Text style={s.small}>{value.fileName}</Text><Image accessibilityLabel={`Xem trước ${label}`} source={{uri:`data:${value.contentType};base64,${value.content}`}} resizeMode="contain" style={{width:'100%',height:180}}/></>}
  </View>;
}
export function FinancialProofView({id,label='Xem chứng từ đã lưu'}:{id:string;label?:string}){
  const [image,setImage]=useState<{id:string;uri:string}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');const lock=useRef(false);
  const view=async()=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');try{const p=readFinancialProof(await api.request(`/marketplace/financial-proofs/${id}`));setImage({id,uri:`data:${p.contentType};base64,${p.content}`});}catch(e){setError(e instanceof Error?e.message:'Không tải được chứng từ.');}finally{lock.current=false;setBusy(false);}};
  return <View style={{gap:8}}><Action title={busy?'Đang tải…':label} disabled={busy} onPress={()=>void view()}/>{!!error&&<Text role="alert" style={s.error}>{error}</Text>}{image?.id===id&&<Image accessibilityLabel="Chứng từ tài chính riêng tư" source={{uri:image.uri}} resizeMode="contain" style={{width:'100%',height:300}}/>}</View>;
}
