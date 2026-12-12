import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api } from '../../services/api';
import { colors } from '../../theme';

export function ShipmentRecheck({id}:{id:string}){
  const pending=useRef(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  const recheck=async()=>{
    if(pending.current)return;pending.current=true;setBusy(true);setError('');setMessage('');
    try{await api.request(`/admin/shipments/${id}/recheck`,'POST');setMessage('Đã yêu cầu đối chiếu. Trạng thái sẽ được cập nhật sau khi GHN xác minh; bạn có thể tải lại đơn để xem kết quả.');}
    catch(e){setError(e instanceof Error?e.message:'Chưa gửi được yêu cầu đối chiếu GHN.');}
    finally{pending.current=false;setBusy(false);}
  };
  return <View style={{gap:6}}><Pressable accessibilityRole="button" disabled={busy} onPress={()=>void recheck()} style={{alignSelf:'flex-start',minHeight:36,justifyContent:'center',borderWidth:1,borderColor:colors.border,borderRadius:7,paddingHorizontal:10,opacity:busy?0.5:1}}><Text style={{fontSize:12,color:colors.primary}}>{busy?'Đang gửi…':'Đối chiếu lại GHN'}</Text></Pressable>{!!message&&<Text accessibilityRole="alert" style={{fontSize:12,color:colors.text}}>{message}</Text>}{!!error&&<Text accessibilityRole="alert" style={{fontSize:12,color:colors.primary}}>{error}</Text>}</View>;
}
