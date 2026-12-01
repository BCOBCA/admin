import { useLocalSearchParams } from 'expo-router';
import { dateRange, validateRange } from '../src/features/dashboard';
import FinanceScreen from '../src/screens/FinanceScreen';
import { financeTabs, type FinanceTab } from '../src/features/finance';

export default function FinancePage(){
  const {view,section,status,from,to,storeId,method}=useLocalSearchParams<{view?:string;section?:string;status?:string;from?:string;to?:string;storeId?:string;method?:string}>();
  const range=typeof from==='string'&&typeof to==='string'&&!validateRange(from,to,undefined,366)?{from,to}:dateRange('thisMonth');
  const tab=typeof view==='string'&&(financeTabs.some(t=>t.key===view)||view==='SETTLEMENTS')?view as FinanceTab:'OVERVIEW';
  return <FinanceScreen key={`${tab}/${section??''}/${status??'ALL'}`} initialRange={range} initialStoreId={typeof storeId==='string'?storeId:''} initialMethod={typeof method==='string'?method:'ALL'} initialTab={tab} initialSection={typeof section==='string'?section:''} initialStatus={typeof status==='string'?status:'ALL'}/>;
}
