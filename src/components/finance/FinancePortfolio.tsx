import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { money } from '../../features/dashboard';
import { readFinancePortfolio, readFinancePage, type FinanceRecord, type FinanceShop } from '../../features/finance';
import { useFinance } from '../../features/useFinance';
import { colors } from '../../theme';
import { Action, Panel, RequestState } from './FinanceUI';
import { f, FinanceMetric, FinanceSkeleton } from './FinanceAnalytics';
import { FinancePagination, FinanceRecordsTable } from './FinanceRecordsTable';

export function FinancePortfolio({query,revision,onSelect,onPage}:{query:string;revision:number;onSelect:(row:FinanceRecord)=>void;onPage:(page:number)=>void}){
  const [retry,setRetry]=useState(0),state=useFinance(`/admin/marketplace-finance/shops/portfolio?${query}`,readFinancePortfolio,revision+retry);
  const open=(shop:FinanceShop)=>onSelect({id:shop.storeId,type:'SHOP_BALANCE',code:shop.storeName,orderId:null,storeId:shop.storeId,storeName:shop.storeName,amount:shop.available,feeAmount:shop.debt,secondaryAmount:shop.pending,status:shop.debt>0?'DEBT':'AVAILABLE',reference:'',reason:'',createdAt:shop.asOf});
  return <Panel title="Tài chính từng cửa hàng"><Text style={f.caption}>Doanh số và quyền lợi phát sinh trong kỳ; các số dư chốt cuối kỳ, gồm khoản từ kỳ trước. Không cộng khả dụng với tiền đã giữ để rút.</Text>
    {state.loading?<FinanceSkeleton/>:<RequestState loading={false} error={state.error} onRetry={()=>setRetry(v=>v+1)}/>}
    {state.data&&!state.loading&&<><ScrollView horizontal><View style={{minWidth:1450,flexGrow:1}}>
      <View style={{flexDirection:'row',gap:16,padding:14,backgroundColor:'#F7F7FA'}}>{['Cửa hàng','Doanh số','Voucher shop','Phí sàn','Shop được hưởng','Chờ quyết toán','Khả dụng','Đóng băng','Đang rút','Đã thanh toán','Cần thu hồi'].map((label,i)=><Text key={label} style={[f.caption,{flex:i===0?1.8:1,textAlign:i===0?'left':'right'}]}>{label}</Text>)}</View>
      {state.data.items.map(shop=><Pressable key={shop.storeId} accessibilityRole="button" accessibilityLabel={`Tài chính cửa hàng ${shop.storeName}`} onPress={()=>open(shop)} style={({pressed})=>({flexDirection:'row',alignItems:'center',gap:16,padding:14,borderBottomWidth:1,borderBottomColor:colors.border,backgroundColor:pressed?colors.primarySoft:colors.surface})}>
        <View style={{flex:1.8,flexDirection:'row',alignItems:'center',gap:10,minWidth:0}}>{shop.logoUrl?<Image source={{uri:shop.logoUrl}} style={{width:32,height:32,borderRadius:7}}/>:<View style={{width:32,height:32,borderRadius:7,backgroundColor:colors.background,alignItems:'center',justifyContent:'center'}}><Text style={f.caption}>{shop.storeName.slice(0,1)}</Text></View>}<Text numberOfLines={2} style={[f.body,f.flex]}>{shop.storeName}</Text></View>
        {[shop.sales,shop.shopDiscount,shop.platformFee,shop.entitlement,shop.pending,shop.available,shop.frozen,shop.reserved,shop.paid,shop.debt].map((amount,i)=><Text key={i} style={[f.amount,{flex:1,textAlign:'right',fontSize:12}]}>{money(amount)}</Text>)}
      </Pressable>)}{!state.data.items.length&&<Text style={[f.caption,{padding:20}]}>Chưa có cửa hàng phù hợp bộ lọc.</Text>}
    </View></ScrollView><FinancePagination page={state.data.page} total={state.data.totalItems} pageSize={state.data.pageSize} onPage={onPage}/></>}
  </Panel>;
}
export function FinanceShopWorkspace({record,query,revision,onBack,onRecord}:{record:FinanceRecord;query:string;revision:number;onBack:()=>void;onRecord:(record:FinanceRecord,section:string)=>void}){
  const [tab,setTab]=useState('OVERVIEW'),[page,setPage]=useState(1),[retry,setRetry]=useState(0);
  const q=new URLSearchParams(query);q.set('storeId',record.id);q.set('page',String(page));q.delete('status');q.delete('search');
  const map:Record<string,string>={PENDING:'SETTLEMENTS',CREDITS:'INTERNAL',WITHDRAWALS:'WITHDRAWALS',ADJUSTMENTS:'ADJUSTMENTS',DEBTS:'DEBTS'};
  if(tab==='PENDING')q.set('status','UNSETTLED');if(tab==='CREDITS')q.set('transactionType','SETTLEMENT_CREDIT');
  const summary=useFinance(tab==='OVERVIEW'?`/admin/marketplace-finance/shops/portfolio?${q}`:null,readFinancePortfolio,revision+retry);
  const rows=useFinance(tab!=='OVERVIEW'?`/admin/marketplace-finance/records/${map[tab]}?${q}`:null,readFinancePage,revision+retry);
  const shop=summary.data?.items[0];
  return <View style={{gap:18}}><Action title="Quay lại cửa hàng" onPress={onBack}/><Text role="heading" aria-level={1} style={{fontSize:22,lineHeight:30,fontWeight:'700',color:colors.text}}>Tài chính · {record.storeName}</Text>
    <View style={f.grid}>{[['OVERVIEW','Tổng quan'],['PENDING','Đơn chờ quyết toán'],['CREDITS','Lịch sử cộng tiền'],['WITHDRAWALS','Lịch sử rút'],['ADJUSTMENTS','Điều chỉnh'],['DEBTS','Công nợ / thu hồi']].map(([key,label])=><Action key={key} title={label} primary={tab===key} onPress={()=>{setTab(key);setPage(1);}}/>)}</View>
    {(summary.loading||rows.loading)?<FinanceSkeleton/>:<RequestState loading={false} error={summary.error||rows.error} onRetry={()=>setRetry(v=>v+1)}/>}
    {tab==='OVERVIEW'&&shop&&<View style={f.grid}>{[['Doanh số trong kỳ',shop.sales],['Giảm giá shop tài trợ',shop.shopDiscount],['Phí sàn trong kỳ',shop.platformFee],['Shop được hưởng trong kỳ',shop.entitlement],['Chờ quyết toán',shop.pending],['Khả dụng',shop.available],['Đóng băng',shop.frozen],['Đang yêu cầu rút',shop.reserved],['Đã thanh toán lũy kế',shop.paid],['Công nợ cần thu hồi',shop.debt]].map(([label,value])=><FinanceMetric key={String(label)} label={String(label)} value={Number(value)}/>)}</View>}
    {rows.data&&tab!=='OVERVIEW'&&<Panel title="Chi tiết phát sinh"><FinanceRecordsTable data={rows.data} section={map[tab]} onSelect={row=>onRecord(row,map[tab])} onPage={setPage}/></Panel>}
  </View>;
}
