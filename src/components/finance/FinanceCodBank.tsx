import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Landmark } from 'lucide-react-native';
import { readCarrierBank, type CarrierBank } from '../../features/carrier-cod';
import { useFinance } from '../../features/useFinance';
import { api } from '../../services/api';
import { colors } from '../../theme';
import { RequestState } from './FinanceUI';
import { SettingsCard, SettingsField, SettingsSave, SettingsStatus, settingsStyles as f } from './FinanceSettingsUI';

export function FinanceCodBank({revision,onSaved}:{revision:number;onSaved:(message:string)=>void}){
  const bank=useFinance('/admin/marketplace-finance/carrier-bank-account',readCarrierBank,revision);
  return <><RequestState loading={bank.loading} error={bank.error} onRetry={()=>onSaved('')}/>{bank.data&&<ContractBank key={bank.data.revision} value={bank.data} onSaved={onSaved}/>}</>;
}
function ContractBank({value,onSaved}:{value:CarrierBank;onSaved:(message:string)=>void}){
  const [bin,setBin]=useState(value.bankBin),[name,setName]=useState(value.bankName),[number,setNumber]=useState(value.accountNumber),[holder,setHolder]=useState(value.accountHolder),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const lock=useRef(false);
  const save=async()=>{
    if(lock.current)return;setError('');
    try{
      if(!/^\d{6}$/.test(bin)||!/^\d{1,19}$/.test(number)||!name.trim()||!holder.trim())throw new Error('Nhập đủ ngân hàng, BIN 6 số, số tài khoản và tên chủ tài khoản.');
      lock.current=true;setBusy(true);
      await api.request('/admin/marketplace-finance/carrier-bank-account','PUT',{bankBin:bin,bankName:name.trim(),accountNumber:number,accountHolder:holder.trim(),expectedRevision:value.revision});
      onSaved('Đã lưu thông tin tài khoản nhận COD theo hợp đồng GHN.');
    }catch(e){setError(e instanceof Error?e.message:'Chưa lưu được tài khoản nhận COD.');}finally{lock.current=false;setBusy(false);}
  };
  return <SettingsCard title="Tài khoản nhận COD từ GHN" description="Thông tin tài khoản sàn đã đăng ký trong hợp đồng GHN." icon={<Landmark size={18} color={colors.primary}/>} badge={<SettingsStatus ready={!!value.accountNumber} label={value.accountNumber?'Đã ghi nhận':'Chưa ghi nhận'}/>} footer={<SettingsSave title="Lưu tài khoản nhận COD" busy={busy} onPress={()=>void save()}/>}>
    <View style={f.row}><SettingsField label="Tên ngân hàng" value={name} onChange={setName} maxLength={100} grow disabled={busy}/><SettingsField label="BIN ngân hàng" value={bin} onChange={setBin} numeric maxLength={6} grow disabled={busy}/></View>
    <View style={f.row}><SettingsField label="Số tài khoản nhận COD" value={number} onChange={setNumber} numeric maxLength={19} grow disabled={busy}/><SettingsField label="Tên chủ tài khoản" value={holder} onChange={setHolder} maxLength={100} grow disabled={busy}/></View>
    <Text style={f.hint}>GHN chuyển COD theo tài khoản trong hợp đồng. Khi tiền về, nhân viên ghi ngày nhận, số tiền và mã giao dịch tại Đối soát vận chuyển.</Text>
    {!!error&&<Text role="alert" style={f.error}>{error}</Text>}
  </SettingsCard>;
}
