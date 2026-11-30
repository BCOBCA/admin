import { Text, View } from 'react-native';
import { StoreSelect } from '../stores/StoreControls';
import { money } from '../../features/dashboard';
import { financeLabels, type CashFilters, type CashSummary } from '../../features/finance';
import { s } from './FinanceUI';

export function FinanceCashTotals({value}:{value:CashSummary}){
  return <View style={[s.row,{alignItems:'stretch'}]}>{[
    {label:'Tổng thu',amount:value.incoming,color:'#22834B'},
    {label:'Tổng chi',amount:-value.outgoing,color:'#C72B37'},
    {label:'Thu trừ chi',amount:value.net,color:value.net<0?'#C72B37':'#22834B'},
  ].map(item=><View key={item.label} style={{flex:1,flexBasis:170,padding:16,borderWidth:1,borderColor:'#EAE7EF',borderRadius:8,gap:7,backgroundColor:'#FAFAFC'}}>
    <Text style={s.muted}>{item.label}</Text><Text style={{fontSize:22,lineHeight:30,fontWeight:'700',color:item.color}}>{money(item.amount)}</Text>
  </View>)}</View>;
}
export function FinanceCashFilters({value,onChange}:{value:CashFilters;onChange:(value:CashFilters)=>void}){
  return <View style={s.row}>
    <StoreSelect label="Chiều tiền" value={value.direction??'ALL'} options={[{key:'ALL',label:'Tất cả'},...['IN','OUT'].map(key=>({key,label:financeLabels[key]}))]} onChange={direction=>onChange({...value,direction})}/>
    <StoreSelect label="Loại thu chi" value={value.transactionType??'ALL'} options={[{key:'ALL',label:'Tất cả'},...['COD_RECEIPT','ONLINE_RECEIPT','WITHDRAW_PAID','REFUND_PAID','CARRIER_FEE_PAYMENT','CARRIER_CASH','CARRIER_COMPENSATION','AFFILIATE_PAID','LEGACY_SHOP_PAID'].map(key=>({key,label:financeLabels[key]}))]} onChange={transactionType=>onChange({...value,transactionType})}/>
    <StoreSelect label="Phương thức" value={value.paymentMethod??'ALL'} options={[{key:'ALL',label:'Tất cả'},...['BANK_TRANSFER','PAYOS','MOMO'].map(key=>({key,label:financeLabels[key]}))]} onChange={paymentMethod=>onChange({...value,paymentMethod})}/>
  </View>;
}
