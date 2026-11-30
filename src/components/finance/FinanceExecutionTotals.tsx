import { Text,View } from 'react-native';
import { money } from '../../features/dashboard';
import { useFinance } from '../../features/useFinance';
import { RequestState,s } from './FinanceUI';

type Totals={pending:number;approved:number;paid:number;processing:number;failed:number;failedCount:number};
function read(value:unknown):Totals{const v=value as Totals;if(!v||![v.pending,v.approved,v.paid,v.processing,v.failed].every(n=>Number.isFinite(n)&&n>=0)||!Number.isSafeInteger(v.failedCount)||v.failedCount<0)throw new Error('Không đọc được tổng hợp khoản chi.');return v;}
export function FinanceExecutionTotals({type,query,revision,onRetry}:{type:'WITHDRAWAL'|'REFUND';query:string;revision:number;onRetry:()=>void}){
  const state=useFinance(`/admin/marketplace-finance/execution-summary/${type}?${query}`,read,revision),d=state.data;
  return <View style={{gap:10}}><RequestState loading={state.loading} error={state.error} onRetry={onRetry}/>{d&&<><Text style={s.small}>Tiền đã chi tính theo ngày chuyển tiền thực tế trong kỳ, gồm cả yêu cầu tạo từ kỳ trước. Các trạng thái còn lại tính trên yêu cầu tạo trong kỳ; khoản đang chuyển nằm trong số đã duyệt.</Text><View style={s.row}>{[['Chờ xử lý',d.pending],['Đã duyệt, chưa chi xong',d.approved],['Đang chuyển / cần đối soát',d.processing],['Đã chi thành công trong kỳ',d.paid],[`Chưa chi xong, có lần thất bại (${d.failedCount})`,d.failed]].map(([label,value])=><View key={String(label)} style={s.field}><Text style={s.small}>{label}</Text><Text style={[s.body,{fontWeight:'700'}]}>{money(Number(value))}</Text></View>)}</View></>}</View>;
}
