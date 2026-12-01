import { Text, View } from 'react-native';
import { Action, s } from './FinanceUI';

export function CarrierActions({section,onSection,onOperation}:{section:string;onSection:(section:string)=>void;onOperation:(kind:'COD'|'FEE'|'CHARGE'|'CLAIM')=>void}) {
  const group=['COD_TRANSFERS','COD_SHIPMENTS'].includes(section)?'COD':['CHARGES','CARRIER_FEES','FEE_PAYMENTS'].includes(section)?'FEE':section==='CLAIMS'?'CLAIM':'HISTORY';
  return <View style={{gap:12,minWidth:0,maxWidth:'100%'}}>
    <View style={s.row}>
      <Action title="Tiền COD" primary={group==='COD'} onPress={()=>onSection('COD_TRANSFERS')}/>
      <Action title="Phí GHN" primary={group==='FEE'} onPress={()=>onSection('CHARGES')}/>
      <Action title="Bồi thường" primary={group==='CLAIM'} onPress={()=>onSection('CLAIMS')}/>
      <Action title="Lịch sử đối soát cũ" primary={group==='HISTORY'} onPress={()=>onSection('CARRIER')}/>
    </View>
    {group==='COD'?<><Text style={s.small}>Theo dõi COD đã thu và số tiền GHN chuyển đủ về tài khoản sàn.</Text><View style={s.row}>
      <Action title="Các lần nhận COD" onPress={()=>onSection('COD_TRANSFERS')}/><Action title="Vận đơn còn phải thu" onPress={()=>onSection('COD_SHIPMENTS')}/><Action title="Ghi nhận COD đã nhận" primary onPress={()=>onOperation('COD')}/>
    </View></>:group==='FEE'?<><Text style={s.small}>Đối chiếu phí thực tế và ghi nhận khoản đã thanh toán riêng cho GHN.</Text><View style={s.row}>
      <Action title="Chi tiết phí vận chuyển" onPress={()=>onSection('CHARGES')}/><Action title="Chứng từ thanh toán" onPress={()=>onSection('FEE_PAYMENTS')}/><Action title="Ghi nhận phí bổ sung" onPress={()=>onOperation('CHARGE')}/><Action title="Xác nhận đã trả phí GHN" primary onPress={()=>onOperation('FEE')}/>
    </View></>:group==='CLAIM'?<Action title="Mở hồ sơ bồi thường" primary onPress={()=>onOperation('CLAIM')}/>:<Text style={s.small}>Tra cứu các phiên đối soát trước đây. Các khoản cấn trừ cũ được giữ để đối chiếu lịch sử.</Text>}
  </View>;
}
