import { createElement, useRef, useState } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';
import { api } from '../../services/api';
import { Action, s } from './CaseUI';

export function CaseThreadReply({refundId,onSaved,buyerOnly=false}:{refundId:string;onSaved:()=>void;buyerOnly?:boolean}){
  const [message,setMessage]=useState(''),[files,setFiles]=useState<File[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const lock=useRef(false),uploaded=useRef(new Map<File,string>());
  const send=async()=>{
    if(lock.current)return;setError('');
    try{
      if(message.trim().length<5)throw new Error('Nội dung trao đổi cần ít nhất 5 ký tự.');
      lock.current=true;setBusy(true);const evidence:string[]=[];
      for(const file of files){let url=uploaded.current.get(file);if(!url){const body=new FormData();body.append('file',file);const data=await api.request('/after-sales/attachments','POST',body,undefined,{timeoutMs:120000}) as {url:string};url=data.url;uploaded.current.set(file,url);}evidence.push(url);}
      await api.request(`/admin/marketplace-finance/returns/${refundId}/messages`,'POST',{reason:message.trim(),evidence});
      setMessage('');setFiles([]);uploaded.current.clear();onSaved();
    }catch(e){setError(e instanceof Error?e.message:'Chưa gửi được trao đổi.');}finally{lock.current=false;setBusy(false);}
  };
  return <View style={{gap:10}}><Text style={s.panelTitle}>{buyerOnly?'Trao đổi với người mua':'Trao đổi với người mua và shop'}</Text><TextInput accessibilityLabel="Nội dung trao đổi của admin" value={message} onChangeText={setMessage} editable={!busy} multiline maxLength={2000} style={s.input}/>{Platform.OS==='web'&&createElement('input',{type:'file',accept:'image/jpeg,image/png,image/webp,video/mp4,video/webm',multiple:true,disabled:busy,'aria-label':'Bằng chứng ảnh hoặc video',onChange:(event:React.ChangeEvent<HTMLInputElement>)=>{const picked=Array.from(event.target.files??[]);if(picked.length>8||picked.some(f=>f.size<=0||f.size>(f.type.startsWith('video/')?25:5)*1024*1024)){setError('Tối đa 8 tệp; ảnh 5 MB, video 25 MB.');return;}setFiles(picked);}})}{!!error&&<Text role="alert" style={s.error}>{error}</Text>}<Action title={busy?'Đang gửi…':'Gửi trao đổi'} disabled={busy} onPress={()=>void send()}/></View>;
}
