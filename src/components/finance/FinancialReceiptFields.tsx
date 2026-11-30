import { createElement } from 'react';
import { Platform,Pressable,Text,TextInput,View } from 'react-native';
import { type FinancialProof } from '../../features/finance-banking';
import { FinancialProofInput } from './FinancialProof';
import { s } from './FinanceUI';

export const bankTimeNow=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,19);
export function bankTime(value:string){
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value))throw new Error('Nhập thời điểm ngân hàng ghi nhận theo giờ Việt Nam.');
  const date=new Date(`${value.length===16?value+':00':value}+07:00`);
  if(!Number.isFinite(date.getTime()))throw new Error('Thời điểm thực nhận không hợp lệ.');return date.toISOString();
}
export function FinancialReceiptFields({at,onAt,proof,onProof,verified,onVerified,onError,disabled=false}:{at:string;onAt:(value:string)=>void;proof:FinancialProof|null;onProof:(value:FinancialProof)=>void;verified:boolean;onVerified:()=>void;onError:(message:string)=>void;disabled?:boolean}){
  return <View style={{gap:12}}><Text style={s.body}>Thời điểm tiền vào ngân hàng (giờ Việt Nam)</Text>{Platform.OS==='web'?createElement('input',{type:'datetime-local',step:1,value:at,'aria-label':'Thời điểm thực nhận',disabled,onChange:(e:{target:{value:string}})=>onAt(e.target.value),style:{minHeight:42,padding:10,border:'1px solid #DFE1E7',borderRadius:7}}):<TextInput accessibilityLabel="Thời điểm thực nhận" value={at} onChangeText={onAt} style={s.input}/>}
    <FinancialProofInput label="Ảnh chứng từ tiền vào tài khoản sàn" value={proof} onChange={onProof} onError={onError} disabled={disabled}/>
    <Pressable accessibilityRole="checkbox" accessibilityState={{checked:verified}} disabled={disabled} onPress={onVerified}><Text style={s.body}>{verified?'☑':'☐'} Đã kiểm tra ngân hàng nhận đủ số tiền và đúng tham chiếu</Text></Pressable>
  </View>;
}
