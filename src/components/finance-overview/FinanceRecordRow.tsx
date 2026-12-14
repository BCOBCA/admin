import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { CaseRecord } from '../../features/complaints';
import { money } from '../../features/dashboard';
import { financeStatusLabel } from '../../features/finance-overview';
import { v, red } from './FinanceOverviewUI';

const typeLabels:Record<string,string>={ONLINE_CAPTURE:'Thanh toán online',WALLET_PAYMENT:'Thanh toán bằng ví',COD_COLLECTION:'Thu hộ COD',REFUND_COMPLETED:'Hoàn tiền thành công',PLATFORM_FEE:'Phí sàn',FEE_REVERSAL:'Điều chỉnh phí sàn',PLATFORM_VOUCHER_COST:'Voucher sàn',VOUCHER_COST_REVERSAL:'Điều chỉnh voucher',PLATFORM_SHIPPING_COST:'Vận chuyển sàn chịu',AFFILIATE_COST:'Hoa hồng Affiliate',AFFILIATE_COST_REVERSAL:'Điều chỉnh Affiliate',SETTLEMENT_CREDIT:'Quyết toán vào ví',SETTLEMENT:'Quyết toán',SETTLEMENT_PREVIEW:'Chờ quyết toán',WITHDRAW_PAID:'Chuyển khoản cửa hàng',SHOP_WITHDRAWAL:'Yêu cầu rút tiền',COD_RECEIPT:'Nhận COD',COD_PERIOD_RECEIPT:'COD đã nhận, chưa phân bổ vận đơn',CARRIER_PERIOD_PAYMENT:'Phí đã trả, chưa phân bổ vận đơn',ONLINE_RECEIPT:'Tiền cổng chuyển về'};
typeLabels.CARRIER_FEE_CONTROL_OFFSET='Bù trừ công nợ phí GHN chưa phân bổ';
typeLabels.CARRIER_FEE_CONTROL_CREDIT='Bù trừ khoản GHN cần hoàn chưa phân bổ';
function methodLabel(method?:string){return ({PAYOS:'Quét mã QR',WALLET:'Ví người dùng',COD:'COD',ONLINE:'Online',MOMO:'MoMo',VNPAY:'VNPay',BANK_TRANSFER:'Chuyển khoản'} as Record<string,string>)[method??'']??'Giao dịch tài chính';}
export function FinanceRecordRow({row,wide,payments,statusLabel,expanded,onPress}:{row:CaseRecord;wide:boolean;payments:boolean;statusLabel:string;expanded:boolean;onPress:()=>void}){
  const success=['PAID','COMPLETED','POSTED','CONFIRMED','SETTLED','CUSTOMER_PAID'].includes(row.status);
  const failure=['REJECTED','EXCEPTION','DEBT','PAYABLE'].includes(row.status);
  const status=<View style={[styles.badge,{backgroundColor:success?'#EEF9F2':failure?'#FFF0F2':'#FFF7EB'}]}><Text style={{fontSize:10,lineHeight:16,color:success?'#188D50':failure?red:'#A56B20',fontWeight:'500'}}>{statusLabel}</Text></View>;
  const amount=row.type==='SHIPPING_QUOTE'?`Báo giá ${money(row.secondaryAmount)}`:money(row.amount);
  const date=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'}).format(new Date(row.createdAt));
  const Arrow=expanded?ChevronDown:ChevronRight;
  return <View style={{borderBottomWidth:1,borderColor:'#EDF0F5'}}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Chi tiết ${row.code||row.reference}`} accessibilityState={{expanded}} onPress={onPress} style={({pressed})=>[{paddingHorizontal:12,paddingVertical:14,backgroundColor:pressed?'#FAFBFD':expanded?'#FCFCFE':'#FFF'},wide&&styles.line]}>
      {wide?<>
        <View style={styles.order}><Text selectable style={[v.label,{fontWeight:'600'}]}>{row.code||row.reference||'Giao dịch'}</Text><Text style={v.muted}>{typeLabels[row.type]??methodLabel(row.paymentMethod)}</Text></View>
        <View style={styles.partner}><Text style={v.label}>{row.storeName||'—'}</Text>{!!row.customerName&&<Text style={v.muted}>{row.customerName}</Text>}</View>
        <View style={styles.date}><Text style={v.label}>{methodLabel(row.paymentMethod)}</Text><Text style={v.muted}>{date}</Text></View>
        <View style={styles.status}>{status}</View>
        <View style={styles.amount}><Text style={[v.amount,row.amount<0&&{color:red}]}>{amount}</Text></View>
        <View style={styles.arrow}><Arrow size={15} color="#9399A5"/></View>
      </>:<View style={{gap:10}}>
        <View style={[v.between,{alignItems:'flex-start'}]}><Text style={[v.label,{fontWeight:'600',flex:1}]}>{row.code||row.reference||'Giao dịch'}</Text><Text style={[v.amount,{maxWidth:'48%'}]}>{amount}</Text><Arrow size={14} color="#9399A5"/></View>
        <Text style={v.muted}>{row.storeName||typeLabels[row.type]||'Giao dịch tài chính'}{row.customerName?` · ${row.customerName}`:''}</Text>
        <View style={[v.between,{flexWrap:'wrap'}]}>{status}<Text style={v.muted}>{date}</Text></View>
      </View>}
    </Pressable>
    {expanded&&<View style={styles.detail}>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:16}}>
        {[['Mã giao dịch',row.id],['Cửa hàng',row.storeName||'—'],...(payments?[['Khách hàng',row.customerName||'Chưa có dữ liệu'],['Phương thức',methodLabel(row.paymentMethod)],['Đã hoàn cho đơn',typeof row.refundedAmount==='number'?money(row.refundedAmount):'Chưa có dữ liệu'],['Trạng thái thanh toán',financeStatusLabel(row.paymentStatus??'')]]:[]),['Ngày ghi nhận',date],['Tham chiếu',row.reference||'—']].map(([label,value])=><View key={label} style={{flexGrow:1,flexBasis:220,minWidth:0,gap:3}}><Text style={v.muted}>{label}</Text><Text selectable style={v.label}>{value}</Text></View>)}
      </View>
      <View style={{gap:3}}><Text style={v.muted}>Ghi chú</Text><Text selectable style={v.label}>{row.reason||'Chưa có ghi chú.'}</Text></View>
    </View>}
  </View>;
}
export const financeRowStyles=StyleSheet.create({line:{flexDirection:'row',alignItems:'center',gap:16},order:{flex:1.4,minWidth:0,gap:4},partner:{flex:1.2,minWidth:0,gap:4},date:{flex:1.1,minWidth:0,gap:4},status:{width:124,alignItems:'flex-start'},amount:{width:145,alignItems:'flex-end'},arrow:{width:16}});
const styles=StyleSheet.create({...financeRowStyles,badge:{alignSelf:'flex-start',paddingHorizontal:8,paddingVertical:4,borderRadius:5,maxWidth:'100%'},detail:{margin:12,marginTop:0,padding:16,borderRadius:8,backgroundColor:'#F7F8FB',gap:16}});
