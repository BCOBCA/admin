import { useRef, useState } from 'react';
import { Platform, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import { CheckCircle2, Clock3, LockKeyhole, Percent, Settings2 } from 'lucide-react-native';
import { parseMoneyInput, readFinanceSettings, type FinanceSettings as Settings } from '../../features/finance';
import { useFinance } from '../../features/useFinance';
import { api } from '../../services/api';
import { colors } from '../../theme';
import { RequestState } from './FinanceUI';
import { FinanceCodBank } from './FinanceCodBank';
import { SettingsCard,SettingsField,SettingsSave,SettingsStatus,settingsStyles as f } from './FinanceSettingsUI';

type Fee={platformFeeRate:number;revision:string};
function readFee(value:unknown):Fee {const v=value as Fee;if(!v||!Number.isFinite(v.platformFeeRate)||v.platformFeeRate<0||v.platformFeeRate>1||typeof v.revision!=='string')throw new Error('Không đọc được cấu hình phí sàn.');return v;}
export function FinanceSettings({revision,onSaved}:{revision:number;onSaved:()=>void}) {
  const {width}=useWindowDimensions(),wide=width>=1180;
  const settings=useFinance('/admin/marketplace-finance/configuration',readFinanceSettings,revision),fee=useFinance('/admin/settings/platform-fee',readFee,revision);
  const [notice,setNotice]=useState('');
  const saved=(message:string)=>{setNotice(message);onSaved();};
  return <View style={styles.page}><View style={styles.intro}><View style={{flex:1,minWidth:0,gap:4}}><Text role="heading" aria-level={2} style={styles.heading}>Thiết lập tài chính</Text><Text style={f.hint}>Quản lý chính sách và phí sàn. GHN chuyển COD về tài khoản đã đăng ký trong hợp đồng.</Text></View><View style={styles.protectionTag}><LockKeyhole size={13} color="#6F7380"/><Text style={styles.tagText}>Bảo vệ người mua · 7 ngày</Text></View></View>
    {!!notice&&<View accessibilityLiveRegion="polite" style={f.notice}><CheckCircle2 size={16} color="#31784D"/><Text style={f.noticeText}>{notice}</Text></View>}
    <View style={[styles.columns,!wide&&{flexDirection:'column'}]}><View style={{flex:wide?1.35:undefined,minWidth:0,gap:18}}><RequestState loading={settings.loading||fee.loading} error={settings.error||fee.error} onRetry={onSaved}/>{settings.data&&fee.data&&<SettingsForm key={settings.data.revision+fee.data.revision} settings={settings.data} fee={fee.data} onSaved={saved}/>}</View></View>
    <FinanceCodBank revision={revision} onSaved={saved}/>
  </View>;
}
function SettingsForm({settings,fee,onSaved}:{settings:Settings;fee:Fee;onSaved:(message:string)=>void}) {
  const [hours,setHours]=useState(String(settings.shopResponseHours)),[min,setMin]=useState(String(settings.minimumWithdrawal)),[max,setMax]=useState(String(settings.maximumWithdrawal)),[sponsor,setSponsor]=useState(settings.sponsorStandardShipping),[rate,setRate]=useState(String(fee.platformFeeRate*100));
  const [busy,setBusy]=useState<'policy'|'fee'|null>(null),[error,setError]=useState<{area:string;message:string}|null>(null);const pending=useRef(false);
  const save=async(which:'policy'|'fee')=>{
    if(pending.current)return;setError(null);
    try {
      let body:unknown,path:string;
      if(which==='policy') {
        if(!/^\d+$/.test(hours)||Number(hours)<1||Number(hours)>168)throw new Error('Thời hạn phản hồi từ 1–168 giờ.');
        body={shopResponseHours:Number(hours),minimumWithdrawal:parseMoneyInput(min),maximumWithdrawal:parseMoneyInput(max),expectedRevision:settings.revision,sponsorStandardShipping:sponsor};path='/admin/marketplace-finance/configuration';
      } else {
        const value=parseMoneyInput(rate);if(value>100)throw new Error('Phí sàn tối đa 100%.');
        body={platformFeeRate:value/100,expectedRevision:fee.revision};path='/admin/settings/platform-fee';
      }
      pending.current=true;setBusy(which);await api.request(path,'PUT',body);
      onSaved(which==='policy'?'Đã lưu chính sách vận hành.':'Đã lưu phí sàn. Tỷ lệ mới áp dụng cho các đơn đặt tiếp theo.');
    } catch(e) {setError({area:which,message:e instanceof Error?e.message:'Chưa lưu được cấu hình.'});}finally{pending.current=false;setBusy(null);}
  };
  return <>
    <SettingsCard title="Chính sách vận hành" description="Thời hạn phản hồi và hạn mức rút tiền của shop." icon={<Settings2 size={18} color={colors.primary}/>} footer={<SettingsSave title="Lưu chính sách" busy={busy==='policy'} disabled={!!busy} onPress={()=>void save('policy')} note="Áp dụng theo chính sách của sàn."/>}>
      <View style={styles.protection}><View style={styles.protectionIcon}><Clock3 size={18} color="#737784"/></View><View style={{flex:1,minWidth:0,gap:3}}><Text style={styles.protectionTitle}>Thời gian bảo vệ người mua</Text><Text style={f.hint}>Tính từ khi vận chuyển xác nhận giao thành công.</Text></View><View style={{alignItems:'flex-end',gap:3}}><Text style={styles.protectionValue}>7 ngày</Text><Text style={styles.fixed}>168 giờ · Cố định</Text></View></View>
      <SettingsField label="Shop phản hồi trong" value={hours} onChange={setHours} unit="giờ" numeric disabled={!!busy} hint="Quá hạn, yêu cầu được chuyển cho admin xử lý."/>
      <View style={f.divider}/><Text style={f.sectionLabel}>Hạn mức rút tiền</Text><View style={f.row}><SettingsField label="Tối thiểu mỗi lần" value={min} onChange={setMin} unit="đ" numeric grow disabled={!!busy}/><SettingsField label="Tối đa mỗi lần" value={max} onChange={setMax} unit="đ" numeric grow disabled={!!busy}/></View>
      <View style={f.divider}/><View style={styles.switchRow}><View style={{flex:1,minWidth:0,gap:4}}><Text style={styles.switchLabel}>Sàn tài trợ phí giao hàng</Text><Text style={f.hint}>Áp dụng cho phí giao hàng thông thường.</Text></View><Switch {...(Platform.OS==='web'?{activeThumbColor:'#FFF'}:{})} accessibilityLabel="Sàn tài trợ phí giao hàng thông thường" value={sponsor} onValueChange={setSponsor} disabled={!!busy} trackColor={{false:'#DDE0E6',true:colors.primary}} thumbColor="#FFF"/></View>
      {error?.area==='policy'&&<Text role="alert" style={f.error}>{error.message}</Text>}
    </SettingsCard>
    <SettingsCard title="Phí sàn" description="Tỷ lệ thu trên giá trị hàng hóa của đơn mới." icon={<Percent size={18} color={colors.primary}/>} badge={<SettingsStatus ready label="Áp dụng đơn mới"/>} footer={<SettingsSave title="Lưu phí sàn" busy={busy==='fee'} disabled={!!busy} onPress={()=>void save('fee')}/>}>
      <View style={styles.feeRow}><View style={{flex:1,minWidth:150,maxWidth:220}}><SettingsField label="Tỷ lệ phí sàn" value={rate} onChange={setRate} unit="%" numeric disabled={!!busy}/></View><Text style={[f.hint,{flex:1,minWidth:180}]}>Đơn đã đặt giữ nguyên tỷ lệ phí. Khoản hoàn tiền được điều chỉnh theo giá trị gốc của đơn.</Text></View>
      {error?.area==='fee'&&<Text role="alert" style={f.error}>{error.message}</Text>}
    </SettingsCard>
  </>;
}
const styles=StyleSheet.create({page:{gap:18,width:'100%',maxWidth:1280,alignSelf:'center'},intro:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:12,paddingVertical:2},heading:{fontSize:18,lineHeight:25,fontWeight:'600',color:colors.text},protectionTag:{flexDirection:'row',alignItems:'center',gap:7},tagText:{fontSize:11,color:colors.muted},columns:{flexDirection:'row',alignItems:'stretch',gap:20},protection:{flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:8,backgroundColor:'#F7F8FA',flexWrap:'wrap'},protectionIcon:{width:34,height:34,backgroundColor:'#FFF',borderRadius:8,alignItems:'center',justifyContent:'center'},protectionTitle:{fontSize:12,lineHeight:18,fontWeight:'600',color:colors.text},protectionValue:{fontSize:18,fontWeight:'600',color:colors.text},fixed:{fontSize:10,color:colors.muted},switchRow:{flexDirection:'row',alignItems:'center',gap:18},switchLabel:{fontSize:12,lineHeight:18,fontWeight:'600',color:colors.text},feeRow:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:20}});
