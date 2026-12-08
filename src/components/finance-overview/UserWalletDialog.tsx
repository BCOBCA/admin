import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { StoreDialog, StoreSelect } from '../stores/StoreControls';
import { api } from '../../services/api';
import { useCaseData } from '../../features/useCaseData';
import { money } from '../../features/dashboard';
import { v } from './FinanceOverviewUI';
import { colors } from '../../theme';

type Withdrawal = { id: string; amount: number; feeAmount: number; netAmount: number; bankName: string; accountNumber: string; accountHolder: string; status: string; requestedAt: string; transactionReference: string };
type Refund = { id: string; orderId: string; amount: number; customerRefundAmount: number; destination: string; status: string; reason: string };
type Result<T> = { items: T[]; totalItems: number; pageSize: number };
const decodeWithdrawals = (value: unknown) => value as Result<Withdrawal>;
const decodeRefunds = (value: unknown) => value as Result<Refund>;
const labels: Record<string, string> = { PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', PAID: 'Đã chuyển tiền', REJECTED: 'Đã từ chối', COMPLETED: 'Đã hoàn tiền' };


export function UserWalletDialog({ visible, onClose, onUpdated }: { visible: boolean; onClose: () => void; onUpdated: () => void }) {
  return <StoreDialog visible={visible} title="Ví người dùng · Rút tiền và hoàn tiền" maxWidth={820} onClose={onClose}>{visible && <WalletOperations onUpdated={onUpdated} />}</StoreDialog>;
}
function WalletOperations({ onUpdated }: { onUpdated: () => void }) {
  const [tab, setTab] = useState<'withdrawals' | 'refunds'>('withdrawals');
  const [status, setStatus] = useState('PENDING');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<Withdrawal | null>(null);
  const [reference, setReference] = useState('');
  const [bank, setBank] = useState<{ bankName: string; accountNumber: string; accountHolder: string } | null>(null);
  const lock = useRef(false);
  const withdrawals = useCaseData( tab === 'withdrawals' ? `/admin/wallet/withdrawals?page=${page}&pageSize=20&status=${status}` : null, decodeWithdrawals, revision);
  const refunds = useCaseData(tab === 'refunds' ? `/admin/refunds?page=${page}&pageSize=20` : null, decodeRefunds, revision);
  const run = async (action: () => Promise<unknown>, write = true) => {
    if (lock.current) return; lock.current = true; setBusy(true); setError('');
    try { await action(); if (write) { setRevision(n => n + 1); setSelected(null); setBank(null); setReference(''); onUpdated(); } }
    catch (e) { setError(e instanceof Error ? e.message : 'Chưa xử lý được yêu cầu.'); }
    finally { lock.current = false; setBusy(false); }
  };
  const update = (item: Withdrawal, next: string) => run(() => api.request(`/admin/wallet/withdrawals/${item.id}/status`, 'PUT', { status: next, transactionReference: reference.trim() }));
  const result = tab === 'withdrawals' ? withdrawals : refunds;
  return <View style={{ gap: 14 }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{<WalletAction title={'Yêu cầu rút tiền'} onPress={() => { setTab('withdrawals'); setPage(1); }} disabled={busy} />}{<WalletAction title={'Hoàn tiền vào ví'} onPress={() => { setTab('refunds'); setPage(1); }} disabled={busy} />}</View>
    <Text style={v.muted}>Chỉ xác nhận đã chi khi ngân hàng đã chuyển tiền thành công. Hoàn tiền vào ví được ghi nhận trực tiếp, không chuyển khoản thêm cho khách.</Text>
    {tab === 'withdrawals' && <StoreSelect label="Trạng thái" value={status} options={['all', 'PENDING', 'APPROVED', 'PAID', 'REJECTED'].map(key => ({ key, label: labels[key] ?? 'Tất cả' }))} onChange={value => { setStatus(value); setPage(1); }} />}
    {(error || result.error) && <Text role="alert" style={{ color: colors.primary }}>{error || result.error}</Text>}
    {result.loading && <ActivityIndicator color={colors.primary} />}
    {tab === 'withdrawals' && withdrawals.data?.items.map(item => <View key={item.id} style={{ gap: 9, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#ECECF2' }}>
      <View style={v.between}><Text style={v.amount}>{money(item.amount)}</Text><Text style={v.label}>{labels[item.status]}</Text></View>
      <Text selectable style={v.muted}>#{item.id.slice(0, 8)} · {item.bankName} · {item.accountNumber} · {item.accountHolder}</Text>
      <Text style={v.muted}>Phí {money(item.feeAmount)} · Khách thực nhận {money(item.netAmount)}</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {item.status === 'PENDING' && <WalletAction title={'Duyệt yêu cầu'} onPress={() => void update(item, 'APPROVED')} disabled={busy} />}
        {['PENDING', 'APPROVED'].includes(item.status) && <WalletAction title={'Từ chối và hoàn lại ví'} onPress={() => void update(item, 'REJECTED')} disabled={busy} />}
        {item.status === 'APPROVED' && <WalletAction title={'Xử lý chuyển khoản'} onPress={() => { setSelected(item); setBank(null); setReference(''); }} disabled={busy} />}
      </View>
      {selected?.id === item.id && <View style={{ gap: 9, padding: 12, backgroundColor: '#FFF7F7', borderRadius: 8 }}>
        {<WalletAction title={'Xem tài khoản nhận tiền'} onPress={() => void run(async () => { setBank(await api.request(`/admin/wallet/withdrawals/${item.id}/bank-details`) as { bankName: string; accountNumber: string; accountHolder: string }); }, false)} disabled={busy} />}
        {bank && <Text selectable style={v.label}>{bank.bankName} · {bank.accountNumber} · {bank.accountHolder}</Text>}
        <TextInput accessibilityLabel="Mã giao dịch ngân hàng" placeholder="Mã giao dịch sau khi chuyển thành công" value={reference} onChangeText={setReference} maxLength={150} editable={!busy} style={{ borderWidth: 1, borderColor: '#DDDDE5', borderRadius: 8, padding: 12, color: colors.text }} />
        {<WalletAction title={'Xác nhận đã chuyển tiền'} onPress={() => void update(item, 'PAID')} disabled={busy || !reference.trim()} />}
      </View>}
    </View>)}
    {tab === 'refunds' && refunds.data?.items.map(item => <View key={item.id} style={{ gap: 9, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#ECECF2' }}>
      <View style={v.between}><Text style={v.amount}>{money(item.customerRefundAmount ?? item.amount)}</Text><Text style={v.label}>{labels[item.status] ?? item.status}</Text></View><Text style={v.muted}>{item.reason}</Text>
      <Text style={v.muted}>{item.destination === 'USER_WALLET' ? 'Hoàn vào ví người dùng' : 'Yêu cầu cũ · Hoàn theo phương thức gốc'}</Text>
      {item.status === 'APPROVED' && item.destination === 'USER_WALLET' && <WalletAction title={'Xác nhận hoàn vào ví'} onPress={() => void run(() => api.request(`/admin/refunds/${item.id}/status`, 'PUT', { status: 'COMPLETED', providerRefundCode: '', restockReturnedItems: false, reason: 'Admin xác nhận hoàn tiền vào ví người dùng' }))} disabled={busy} />}
    </View>)}
    {result.data && !result.data.items.length && <Text style={v.muted}>Chưa có yêu cầu.</Text>}
    <View style={v.between}>{<WalletAction title={'Trang trước'} onPress={() => setPage(n => n - 1)} disabled={busy || page <= 1} />}<Text style={v.muted}>Trang {page}</Text>{<WalletAction title={'Trang sau'} onPress={() => setPage(n => n + 1)} disabled={busy || !result.data || page * result.data.pageSize >= result.data.totalItems} />}</View>
    {result.error && <WalletAction title={'Thử lại'} onPress={() => setRevision(n => n + 1)} disabled={busy} />}
  </View>;
}

function WalletAction({title,onPress,disabled}:{title:string;onPress:()=>void;disabled:boolean}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={disabled} onPress={onPress} style={{minHeight:40,paddingHorizontal:12,justifyContent:'center',borderWidth:1,borderColor:'#FFD0D0',borderRadius:8,opacity:disabled?0.45:1}}><Text style={{color:colors.primary,fontSize:13}}>{title}</Text></Pressable>;
}
