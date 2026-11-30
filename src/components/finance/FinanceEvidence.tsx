import { Text } from 'react-native';
import { useFinance } from '../../features/useFinance';
import { Panel,RequestState,s } from './FinanceUI';
import { FinancialProofView } from './FinancialProof';

function read(value:unknown):string[]{if(!Array.isArray(value)||!value.every(v=>typeof v==='string'))throw new Error('Không đọc được danh sách chứng từ.');return value;}
export function FinanceEvidence({type,id,revision,onRetry}:{type:'RECEIPT'|'COMPENSATION';id:string;revision:number;onRetry:()=>void}){
  const state=useFinance(`/admin/marketplace-finance/evidence/${type}/${id}`,read,revision);
  return <Panel title="Chứng từ thực nhận"><RequestState loading={state.loading} error={state.error} onRetry={onRetry}/>{state.data?.map((proof,index)=><FinancialProofView key={proof} id={proof} label={`Xem chứng từ ${index+1}`}/>)}{state.data?.length===0&&<Text style={s.small}>Chưa lưu ảnh theo quy trình chứng từ mới. Không suy diễn đây là tiền đã được kiểm tra lại.</Text>}</Panel>;
}
