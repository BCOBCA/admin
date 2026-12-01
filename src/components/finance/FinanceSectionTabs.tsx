import { View } from 'react-native';
import { Action, s } from './FinanceUI';

export function FinanceTransactionTabs({section,direction,onChange}:{section:string;direction?:string;onChange:(section:string,direction?:string)=>void}){
  return <View style={s.row}>{[{key:'EVENTS',label:'Tất cả giao dịch'},{key:'CASH',direction:'IN',label:'Tiền thực thu'},{key:'CASH',direction:'OUT',label:'Tiền thực chi'},{key:'INTERNAL',label:'Ghi nhận nội bộ'},{key:'ADJUSTMENTS',label:'Điều chỉnh tài chính'}].map(item=><Action key={item.key+(item.direction??'')} title={item.label} primary={section===item.key&&(item.direction?direction===item.direction:!direction)} onPress={()=>onChange(item.key,item.direction)}/>)}</View>;
}
export function FinanceStatusTabs({kind,status,onChange}:{kind:'WITHDRAWALS'|'REFUNDS';status:string;onChange:(status:string)=>void}){
  const items=[{key:'ALL',label:'Tất cả'},{key:'PENDING',label:kind==='REFUNDS'?'Chờ hoàn':'Chờ xử lý'},{key:'PROCESSING',label:kind==='REFUNDS'?'Đang hoàn':'Đang thanh toán'},{key:kind==='REFUNDS'?'COMPLETED':'PAID',label:'Thành công'},{key:'FAILED_OR_UNKNOWN',label:'Từ chối / thất bại / chưa rõ'}];
  return <View style={s.row}>{items.map(item=><Action key={item.key} title={item.label} primary={status===item.key} onPress={()=>onChange(item.key)}/>)}</View>;
}
