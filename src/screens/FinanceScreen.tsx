import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { Platform, ScrollView, Share, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Banknote, ChartColumn, Coins, Download, FileText, RotateCcw, Search, Settings, Truck, Wallet } from 'lucide-react-native';
import { DateRangePicker } from '../components/dashboard/DateRangePicker';
import { StoreSelect } from '../components/stores/StoreControls';
import { dateRange, type Preset } from '../features/dashboard';
import { financeLabels, financeQuery, financeTabs, readCashSummary, type CashFilters, readFinanceOverview, readFinancePage, type FinanceRecord, type FinanceTab } from '../features/finance';
import { useFinance } from '../features/useFinance';
import { FinanceOverview } from '../components/finance/FinanceOverview';
import { FinanceCashTotals, FinanceCashFilters } from '../components/finance/FinanceCash';
import { FinanceExecutionTotals } from '../components/finance/FinanceExecutionTotals';
import { Action, FinanceRows, Panel, RequestState, s } from '../components/finance/FinanceUI';
import { FinanceSettings } from '../components/finance/FinanceSettings';
import { FinanceDetail } from '../components/finance/FinanceDetail';
import { FinanceException } from '../components/finance/FinanceException';
import { CarrierPeriodPanel } from '../components/finance/CarrierCodPanel';
import { CarrierPaymentCreate,CarrierPaymentDetail } from '../components/finance/CarrierPayments';
import { CarrierActions } from '../components/finance/CarrierActions';
import { FinanceOperation } from '../components/finance/FinanceOperation';
import { api } from '../services/api';
import { colors } from '../theme';

const icons=[ChartColumn,FileText,Coins,Truck,Wallet,Banknote,RotateCcw,Settings];
export default function FinanceScreen({initialTab='OVERVIEW',initialSection='',caseManagement=false}:{initialTab?:FinanceTab;initialSection?:string;caseManagement?:boolean}){
  const {width}=useWindowDimensions(),small=width<760;
  const [tab,setTab]=useState<FinanceTab>(initialTab),[sub,setSub]=useState(initialSection),[range,setRange]=useState(()=>dateRange('thisMonth')),[preset,setPreset]=useState<Preset>('thisMonth');
  const [cashFilters,setCashFilters]=useState<CashFilters>({});
  const [page,setPage]=useState(1),[search,setSearch]=useState(''),[draft,setDraft]=useState(''),[status,setStatus]=useState('ALL'),[revision,setRevision]=useState(0);
  const [selected,setSelected]=useState<{record:FinanceRecord;section:string}|null>(null),[operation,setOperation]=useState<'COD'|'FEE'|'CHARGE'|'RECEIPT'|'CLAIM'|null>(null),[notice,setNotice]=useState(''),[exporting,setExporting]=useState(false),[exportError,setExportError]=useState(''),[exception,setException]=useState(false);const exportLock=useRef(false);
  const section=sub||(tab==='OVERVIEW'?'CASH':tab==='CARRIER'?'COD_TRANSFERS':tab==='TRANSACTIONS'?'CASH':tab),query=financeQuery(range,page,search,status,'',section==='CASH'?cashFilters:{});
  const cash=useFinance(section==='CASH'&&tab==='TRANSACTIONS'?`/admin/marketplace-finance/cash-flow/summary?${query}`:null,readCashSummary,revision);
  const overview=useFinance(tab==='OVERVIEW'&&sub!=='PAYMENTS'?`/admin/marketplace-finance/overview?${financeQuery(range)}`:null,readFinanceOverview,revision);
  const records=useFinance((tab!=='OVERVIEW'||sub==='PAYMENTS')&&tab!=='CONFIGURATION'?`/admin/marketplace-finance/records/${section}?${query}`:null,readFinancePage,revision);
  const refresh=()=>setRevision(r=>r+1);
  const changeTab=(next:FinanceTab)=>{setTab(next);setSub('');setCashFilters({});setPage(1);setStatus('ALL');setSearch('');setDraft('');setSelected(null);setNotice('');};
  const select=(record:FinanceRecord,source=section)=>setSelected({record,section:source});
  const exportReport=async()=>{
    if(exportLock.current)return;exportLock.current=true;setExporting(true);setExportError('');
    try{const value=await api.request(`/admin/marketplace-finance/report/${tab==='OVERVIEW'&&sub!=='PAYMENTS'?'CASH':section}?${query}`) as {fileName:string;content:string};if(!value||typeof value.fileName!=='string'||typeof value.content!=='string')throw new Error('Báo cáo xuất không hợp lệ.');
      if(Platform.OS==='web'){const url=URL.createObjectURL(new Blob(['\uFEFF'+value.content],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download=value.fileName;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}else await Share.share({title:value.fileName,message:value.content});
      setNotice('Đã xuất toàn bộ dữ liệu phù hợp bộ lọc.');
    }catch(e){setExportError(e instanceof Error?e.message:'Chưa xuất được báo cáo.');}finally{exportLock.current=false;setExporting(false);}
  };
  const data=overview.data;
  return <ScrollView style={styles.page} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content,width<600&&{padding:12}]}>
    {selected?['COD_TRANSFERS','FEE_PAYMENTS'].includes(selected.section)?<CarrierPaymentDetail kind={selected.section==='COD_TRANSFERS'?'COD':'FEE'} id={selected.record.id} revision={revision} onBack={()=>setSelected(null)} onSaved={refresh}/>:<FinanceDetail caseManagement={caseManagement} onPayFees={()=>setOperation('FEE')} key={`${selected.section}/${selected.record.id}`} record={selected.record} section={selected.section} range={range} revision={revision} onBack={()=>setSelected(null)} onSaved={()=>{refresh();setNotice('Đã lưu kết quả và cập nhật dữ liệu tài chính.');}}/>:<>
      <View style={[s.between,{flexWrap:'wrap'}]}><View style={[s.row,{flex:1,minWidth:250,flexWrap:'nowrap',gap:12}]}><Wallet size={29} color={colors.primary}/><View style={{flex:1,gap:4}}><Text role="heading" aria-level={1} style={styles.title}>{caseManagement?'Xử lý khiếu nại và trả hàng':'Quản lý Tài chính'}</Text><Text style={s.muted}>Theo dõi tiền thực nhận, quyết toán, vận chuyển và chi trả cho cửa hàng.</Text></View></View>{tab!=='CONFIGURATION'&&<View style={[s.row,{maxWidth:'100%',minWidth:0}]}><DateRangePicker maxDays={366} presets={['today','week','month','thisMonth','quarter','year','custom']} range={range} preset={preset} onChange={(r,p)=>{setRange(r);setPreset(p);setPage(1);setSelected(null);}}/><Action title={exporting?'Đang xuất…':'Xuất báo cáo'} disabled={exporting} icon={<Download size={15} color={colors.primary}/>} onPress={()=>void exportReport()}/></View>}</View>
      {!caseManagement&&<View accessibilityRole="tablist" accessibilityLabel="Nghiệp vụ tài chính" style={styles.tabs}>{financeTabs.map((item,i)=>{const Icon=icons[i];return <View key={item.key} style={{flexGrow:width>1200?1:0}}><Action title={item.label} primary={tab===item.key} icon={<Icon size={14} color={tab===item.key?'#FFF':colors.primary}/>} onPress={()=>changeTab(item.key)}/></View>;})}</View>}
      {!!notice&&<Text accessibilityLiveRegion="polite" style={[s.body,{color:'#278552'}]}>{notice}</Text>}{!!exportError&&<Text role="alert" style={s.error}>{exportError}</Text>}
      {tab==='OVERVIEW'&&sub!=='PAYMENTS'?<><RequestState loading={overview.loading} error={overview.error} onRetry={refresh}/>{data&&<FinanceOverview data={data} onPayments={()=>{setSub('PAYMENTS');setPage(1);setStatus('ALL');}} onCash={()=>changeTab('TRANSACTIONS')} onShops={()=>changeTab('STORES')} onCarrier={()=>changeTab('CARRIER')} onSettlement={()=>changeTab('SETTLEMENTS')} onSelect={r=>select(r,'CASH')}/>}</>:tab==='CONFIGURATION'?<FinanceSettings revision={revision} onSaved={refresh}/>:<>
        {tab==='CARRIER'&&<CarrierPeriodPanel range={range} revision={revision}/>}<Panel title={section==='PAYMENTS'?'Thanh toán của khách':section==='DEBTS'?'Tiền shop còn nợ sàn':section==='TRANSACTIONS'?'Sổ bút toán nội bộ':financeTabs.find(t=>t.key===tab)?.label??'Tài chính'} action={<View style={[s.row,{flexShrink:1,maxWidth:'100%'}]}>{tab==='CARRIER'&&<CarrierActions section={section} onSection={value=>{setSub(value);setPage(1);setStatus('ALL');}} onOperation={setOperation}/>}{tab==='REFUNDS'&&!caseManagement&&<Action title="Xem hồ sơ khiếu nại / trả hàng" onPress={()=>router.push('/complaints')}/>}
{section==='PAYMENTS'&&<><Action title="Về tổng quan" onPress={()=>changeTab('OVERVIEW')}/><Action title="Ghi nhận tiền về tài khoản sàn" primary onPress={()=>setOperation('RECEIPT')}/></>}{tab==='STORES'&&<><Action title="Tất cả cửa hàng" onPress={()=>{setSub('STORES');setPage(1);setStatus('ALL');}}/><Action title="Shop còn nợ sàn" onPress={()=>{setSub('DEBTS');setPage(1);setStatus('ALL');}}/><Action title="Sổ bút toán nội bộ" onPress={()=>{setSub('TRANSACTIONS');setPage(1);setStatus('ALL');}}/></>}{tab==='REFUNDS'&&caseManagement&&<><Action title="Tạo yêu cầu ngoại lệ" onPress={()=>setException(true)}/><Action title="Trả hàng / hoàn tiền" onPress={()=>{setSub('REFUNDS');setPage(1);setStatus('ALL');}}/><Action title="Khiếu nại" onPress={()=>{setSub('COMPLAINTS');setPage(1);setStatus('ALL');}}/></>}</View>}>
          <Text style={s.small}>{tab==='SETTLEMENTS'?'Tự động cộng số dư shop sau 7 ngày từ giao thành công khi khách đã thanh toán và không còn tranh chấp. Không chờ GHN chuyển COD về sàn.':tab==='STORES'?'Số dư toàn bộ cửa hàng tại thời điểm cuối kỳ đã chọn.':'Danh sách phát sinh trong kỳ; mở một dòng để kiểm tra lịch sử và trạng thái xử lý hiện tại.'}</Text>
          {['WITHDRAWALS','REFUNDS'].includes(section)&&!caseManagement&&<FinanceExecutionTotals type={section==='WITHDRAWALS'?'WITHDRAWAL':'REFUND'} query={financeQuery(range)} revision={revision} onRetry={refresh}/>}
          {section==='CASH'&&<><Text style={s.small}>Chỉ ghi nhận tiền đã thực sự vào hoặc ra tài khoản sàn. Bút toán cộng và giữ số dư shop nằm trong Số dư cửa hàng.</Text><FinanceCashFilters value={cashFilters} onChange={v=>{setCashFilters(v);setPage(1);}}/><RequestState loading={cash.loading} error={cash.error} onRetry={refresh}/>{cash.data&&!cash.loading&&<FinanceCashTotals value={cash.data}/>}</>}
          <View style={[s.row,{alignItems:'center'}]}><View style={[styles.search,{flex:1,minWidth:180}]}><Search size={15} color={colors.muted}/><TextInput accessibilityLabel="Tìm giao dịch tài chính" value={draft} onChangeText={setDraft} onSubmitEditing={()=>{setSearch(draft);setPage(1);}} placeholder="Tìm mã, tên shop hoặc tham chiếu…" style={{flex:1,minWidth:0,fontSize:12,color:colors.text}}/></View><StoreSelect label="Trạng thái" value={status} options={[{key:'ALL',label:'Tất cả'},...['PENDING','APPROVED','PAID','SETTLED','READY_TO_SETTLE','PROTECTION','WAITING_PAYMENT','FINANCE_REVIEW','NO_SETTLEMENT','RETURN_HOLD','REJECTED','EXCEPTION','CONFIRMED','DEBT','PAYABLE','ESTIMATED','COMPLETED','OPEN'].map(key=>({key,label:financeLabels[key]}))]} onChange={v=>{setStatus(v);setPage(1);}}/><Action title="Lọc" primary onPress={()=>{setSearch(draft);setPage(1);}}/><Action title="Đặt lại" onPress={()=>{setSearch('');setDraft('');setStatus('ALL');setCashFilters({});setPage(1);}}/></View>
          <RequestState loading={records.loading} error={records.error} onRetry={refresh}/>{records.data&&<FinanceRows page={records.data} section={section} compact={small} onSelect={r=>select(r)} onPage={setPage}/>}</Panel>
      </>}
    </>}
    {exception&&<FinanceException range={range} onClose={()=>setException(false)} onSaved={()=>{setException(false);refresh();}}/>}
    {(operation==='COD'||operation==='FEE')&&<CarrierPaymentCreate kind={operation} range={range} onClose={()=>setOperation(null)} onSaved={id=>{const kind=operation;setOperation(null);refresh();setSelected({section:kind==='COD'?'COD_TRANSFERS':'FEE_PAYMENTS',record:{id,type:kind==='COD'?'COD_RECEIPT':'CARRIER_FEE_PAYMENT',code:'',orderId:null,storeId:null,storeName:'GHN',amount:0,feeAmount:0,secondaryAmount:0,status:kind==='COD'?'CONFIRMED':'PAID',reference:'',reason:'',createdAt:new Date().toISOString()}});}}/>}
    {operation&&operation!=='COD'&&operation!=='FEE'&&<FinanceOperation kind={operation} range={range} onClose={()=>setOperation(null)} onSaved={()=>{setOperation(null);refresh();setNotice('Đã ghi nhận chứng từ. Kiểm tra trạng thái khớp hoặc chênh lệch trong danh sách.');}}/>}
  </ScrollView>;
}
const styles=StyleSheet.create({page:{flex:1,backgroundColor:colors.background},content:{padding:20,gap:16,paddingBottom:32},title:{fontSize:23,lineHeight:30,fontWeight:'700',color:colors.text},tabs:{flexDirection:'row',flexWrap:'wrap',gap:6,paddingBottom:12,borderBottomWidth:1,borderBottomColor:colors.border},kpis:{flexDirection:'row',flexWrap:'wrap',gap:10},kpi:{flex:1,flexBasis:160,minWidth:150,borderWidth:1,borderColor:'#F1E9EC',borderRadius:10,padding:13},kpiIcon:{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center'},kpiLabel:{fontSize:10,lineHeight:16,color:colors.text,fontWeight:'500'},kpiAmount:{fontSize:16,lineHeight:23,fontWeight:'700',color:colors.text},columns:{flexDirection:'row',gap:14,alignItems:'stretch'},divider:{height:1,backgroundColor:colors.border},notes:{gap:6,paddingHorizontal:4},search:{minHeight:40,borderWidth:1,borderColor:colors.border,borderRadius:7,paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:8}});
