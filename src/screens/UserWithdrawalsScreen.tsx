import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { ArrowDownToLine, Search } from 'lucide-react-native';
import { api } from '../services/api';
import { useCaseData } from '../features/useCaseData';
import { money } from '../features/dashboard';
import { canRejectWithdrawal, readBankDetails, readReceiptFile, readWithdrawalProof, readWithdrawals, rejectionInput, withdrawalLabels, type BankDetails, type Receipt, type UserWithdrawal } from '../features/user-withdrawals';
import { StoreDialog, StoreSelect } from '../components/stores/StoreControls';
import { WithdrawalAction, WithdrawalPayoutDialog } from '../components/finance-overview/WithdrawalPayoutDialog';
import { colors } from '../theme';

export default function UserWithdrawalsScreen() {
  const wide = useWindowDimensions().width >= 1000;
  const [status, setStatus] = useState('all'), [page, setPage] = useState(1), [draft, setDraft] = useState(''), [search, setSearch] = useState(''), [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<UserWithdrawal | null>(null), [reject, setReject] = useState<UserWithdrawal | null>(null), [reason, setReason] = useState('');
  const [bank, setBank] = useState<BankDetails | null>(null), [receipt, setReceipt] = useState<Receipt | null>(null), [reference, setReference] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [bankFailureVerified, setBankFailureVerified] = useState(false);
  const lock = useRef(false);
  const list = useCaseData(`/admin/wallet/withdrawals?page=${page}&pageSize=20&status=${status}&search=${encodeURIComponent(search)}`, readWithdrawals, revision);
  useEffect(() => { const timer = setTimeout(() => { setSearch(draft.trim()); setPage(1); }, 300); return () => clearTimeout(timer); }, [draft]);
  useEffect(() => { const timer = setInterval(() => { if (!lock.current) setRevision(n => n + 1); }, 30000); return () => clearInterval(timer); }, []);
  const refresh = () => setRevision(n => n + 1);
  const run = async (operation: () => Promise<void>) => { if (lock.current) return; lock.current = true; setBusy(true); setError(''); try { await operation(); } catch (e) { setError(e instanceof Error ? e.message : 'Không xử lý được yêu cầu. Vui lòng thử lại.'); refresh(); } finally { lock.current = false; setBusy(false); } };
  const loadPrivate = async (item: UserWithdrawal) => {
    if (item.status !== 'APPROVED' || item.canProcessPayout) setBank(readBankDetails(await api.request(`/admin/wallet/withdrawals/${item.id}/bank-details`)));
    if (item.hasProof) setReceipt(readWithdrawalProof(await api.request(`/admin/wallet/withdrawals/${item.id}/proof`)));
  };
  const show = (item: UserWithdrawal) => { if (lock.current) return; setSelected(item); setReceipt(null); setBank(null); setReference(item.transactionReference); void run(() => loadPrivate(item)); };
  const approve = (item: UserWithdrawal) => void run(async () => {
    await api.request(`/admin/wallet/withdrawals/${item.id}/status`, 'PUT', { status: 'APPROVED' });
    const approved = { ...item, status: 'APPROVED', canProcessPayout: true }; setSelected(approved); setBank(null); setReceipt(null); setReference(''); refresh(); await loadPrivate(approved);
  });
  const upload = (file: File) => { if (!selected || lock.current) return; const item = selected; void run(async () => {
    const image = await readReceiptFile(file);
    await api.request(`/admin/wallet/withdrawals/${item.id}/proof`, 'PUT', image, undefined, { timeoutMs: 60000 });
    const saved = readWithdrawalProof(await api.request(`/admin/wallet/withdrawals/${item.id}/proof`)); setReceipt(saved); setSelected({ ...item, hasProof: true, bankConfirmedAt: saved.bankConfirmedAt ?? saved.uploadedAt }); refresh();
  }); };
  const complete = () => { if (!selected) return; const item = selected; void run(async () => { await api.request(`/admin/wallet/withdrawals/${item.id}/status`, 'PUT', { status: 'PAID', transactionReference: reference.trim() }); setSelected(null); setReceipt(null); setBank(null); refresh(); }); };
  const rejectItem = () => { if (!reject || (reject.status === 'APPROVED' && !bankFailureVerified)) return; const item = reject; void run(async () => { await api.request(`/admin/wallet/withdrawals/${item.id}/status`, 'PUT', rejectionInput(reason, bankFailureVerified)); setReject(null); setSelected(null); setReceipt(null); setBank(null); setReason(''); setBankFailureVerified(false); refresh(); }); };
  return <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: wide ? 24 : 14, gap: 18, width: '100%', maxWidth: 1500, alignSelf: 'center' }}>
    <View style={s.between}><View style={{ flex: 1, gap: 6 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><ArrowDownToLine size={24} color={colors.primary} /><Text accessibilityRole="header" style={s.title}>Yêu cầu rút tiền</Text></View><Text style={s.muted}>Theo dõi, xác nhận và chuyển khoản các yêu cầu rút từ ví người dùng.</Text></View></View>
    <View style={s.panel}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingBottom: 16 }}>
        <View style={s.search}><Search size={18} color="#8B91A2" /><TextInput accessibilityLabel="Tìm yêu cầu rút tiền" placeholder="Tìm mã yêu cầu, người dùng, ngân hàng..." value={draft} onChangeText={setDraft} maxLength={200} style={{ flex: 1, minWidth: 0, height: 42, fontSize: 13, color: colors.text, outlineStyle: 'solid', outlineWidth: 0 }} /></View>
        <StoreSelect label="Trạng thái" value={status} options={[{ key: 'all', label: 'Tất cả' }, ...Object.entries(withdrawalLabels).map(([key, label]) => ({ key, label }))]} onChange={value => { setStatus(value); setPage(1); }} />
      </View>
      {!!(list.error || (!selected && !reject && error)) && <View style={{ gap: 9, padding: 12 }}><Text accessibilityRole="alert" style={{ ...s.muted, color: colors.primary }}>{list.error || error}</Text><WithdrawalAction title="Thử lại" onPress={refresh} /></View>}
      {list.loading && <ActivityIndicator accessibilityLabel="Đang tải yêu cầu rút tiền" color={colors.primary} />}
      {wide && <View style={[s.row, { backgroundColor: '#F6F7FB', borderRadius: 8, minHeight: 40 }]}><Text style={[s.heading, { flex: 1.3 }]}>Người dùng / Yêu cầu</Text><Text style={[s.heading, { flex: 1.2 }]}>Ngân hàng</Text><Text style={[s.heading, { flex: 1 }]}>Số tiền / Thực nhận</Text><Text style={[s.heading, { flex: .85 }]}>Trạng thái</Text><Text style={[s.heading, { flex: 1.3, textAlign: 'right' }]}>Thao tác</Text></View>}
      {list.data?.items.map(item => <View key={item.id} style={[s.row, !wide && { flexDirection: 'column', alignItems: 'stretch', paddingVertical: 15, gap: 10 }]}>
        <View style={{ flex: wide ? 1.3 : undefined, minWidth: 0, gap: 5 }}><Text style={s.label}>{item.userName || 'Người dùng'}</Text><Text style={s.muted}>{item.userEmail}</Text><Text selectable style={s.muted}>#{item.id.slice(0, 8).toUpperCase()} · {new Date(item.requestedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' })}</Text></View>
        <View style={{ flex: wide ? 1.2 : undefined, minWidth: 0, gap: 5 }}><Text style={s.label}>{item.bankName}</Text><Text style={s.muted}>{item.accountNumber} · {item.accountHolder}</Text></View>
        <View style={{ flex: wide ? 1 : undefined, minWidth: 0, gap: 5 }}><Text style={s.label}>{money(item.amount)}</Text><Text style={{ ...s.muted, color: colors.primary }}>Thực nhận {money(item.netAmount)}</Text></View>
        <View style={{ flex: wide ? .85 : undefined, minWidth: 0, gap: 5 }}><Text style={{ alignSelf: 'flex-start', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5, fontSize: 11, fontWeight: '600', color: item.status === 'PAID' ? '#16824C' : item.status === 'REJECTED' ? '#C6354B' : '#9A7220', backgroundColor: item.status === 'PAID' ? '#EAF7EF' : item.status === 'REJECTED' ? '#FFF0F3' : '#FFF7E5' }}>{withdrawalLabels[item.status]}</Text>{item.hasProof && <Text style={s.muted}>Đã có chứng từ</Text>}</View>
        <View style={{ flex: wide ? 1.3 : undefined, flexDirection: 'row', justifyContent: wide ? 'flex-end' : 'flex-start', flexWrap: 'wrap', gap: 7 }}>
          {item.status === 'PENDING' && <WithdrawalAction title="Xác nhận" primary disabled={busy} onPress={() => approve(item)} />}
          {item.status === 'APPROVED' && item.canProcessPayout && <WithdrawalAction title="Chuyển khoản" primary disabled={busy} onPress={() => show(item)} />}
          {canRejectWithdrawal(item) ? <WithdrawalAction title="Từ chối" disabled={busy} onPress={() => { setReason(''); setError(''); setBankFailureVerified(false); setReject(item); }} /> : <WithdrawalAction title="Xem chi tiết" disabled={busy} onPress={() => show(item)} />}
        </View>
      </View>)}
      {!list.loading && list.data?.items.length === 0 && <Text style={{ ...s.muted, textAlign: 'center', padding: 32 }}>Chưa có yêu cầu rút tiền phù hợp.</Text>}
      <View style={[s.between, { paddingTop: 16 }]}><Text style={s.muted}>{list.data ? `${list.data.totalItems} yêu cầu` : ''}</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><WithdrawalAction title="Trước" disabled={busy || page <= 1} onPress={() => setPage(n => n - 1)} /><Text style={s.muted}>Trang {page} / {Math.max(1, list.data?.totalPages ?? 1)}</Text><WithdrawalAction title="Sau" disabled={busy || !list.data || page >= list.data.totalPages} onPress={() => setPage(n => n + 1)} /></View></View>
    </View>
    {selected && !reject && <WithdrawalPayoutDialog item={selected} bank={bank} receipt={receipt} reference={reference} busy={busy} error={error} onReference={setReference} onUpload={upload} onRetry={() => void run(() => loadPrivate(selected))} onComplete={complete} onReject={() => { setReject(selected); setReason(''); setError(''); setBankFailureVerified(false); }} onClose={() => { if (!busy) { setSelected(null); setBank(null); setReceipt(null); setError(''); } }} />}
    {reject && <StoreDialog visible title="Từ chối yêu cầu rút tiền" maxWidth={450} onClose={() => { if (!busy) { setReject(null); setError(''); } }}><View style={{ gap: 13 }}><Text style={s.muted}>Yêu cầu #{reject.id.slice(0, 8).toUpperCase()} · {money(reject.amount)}. Số tiền đang giữ sẽ được trả lại ví người dùng.</Text>
      {reject.status === 'APPROVED' && <Pressable accessibilityRole="checkbox" accessibilityLabel="Đã xác minh ngân hàng chưa chuyển tiền" accessibilityState={{ checked: bankFailureVerified, disabled: busy }} disabled={busy} onPress={() => setBankFailureVerified(value => !value)} style={{ flexDirection: 'row', gap: 9, alignItems: 'flex-start' }}><Text style={s.label}>{bankFailureVerified ? '☑' : '☐'}</Text><Text style={{ ...s.muted, flex: 1 }}>Tôi đã đối chiếu ngân hàng: tiền chưa được chuyển hoặc giao dịch đã thất bại và không bị trừ tiền. Nếu kết quả chưa rõ, tiếp tục giữ yêu cầu để đối soát.</Text></Pressable>}
      <TextInput accessibilityLabel="Lý do từ chối rút tiền" placeholder="Nhập lý do để thông báo cho người dùng..." value={reason} onChangeText={setReason} editable={!busy} multiline maxLength={1000} style={{ borderWidth: 1, borderColor: '#E1E4ED', borderRadius: 9, padding: 12, minHeight: 110, textAlignVertical: 'top', color: colors.text, fontSize: 13 }} />{!!error && <Text accessibilityRole="alert" style={{ ...s.muted, color: colors.primary }}>{error}</Text>}<View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}><WithdrawalAction title="Hủy" disabled={busy} onPress={() => { setReject(null); setError(''); }} /><WithdrawalAction title="Xác nhận từ chối" primary disabled={busy || !reason.trim() || !canRejectWithdrawal(reject) || (reject.status === 'APPROVED' && !bankFailureVerified)} onPress={rejectItem} /></View></View></StoreDialog>}
  </ScrollView>;
}
const s = StyleSheet.create({ title: { fontSize: 24, lineHeight: 32, fontWeight: '700', color: colors.text }, between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }, panel: { borderWidth: 1, borderColor: '#E7E9F1', backgroundColor: '#FFFFFF', borderRadius: 13, padding: 16 }, search: { flex: 1, minWidth: 210, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: '#E3E6EE', borderRadius: 9 }, row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 16, gap: 14, borderBottomWidth: 1, borderBottomColor: '#F0F1F6' }, heading: { color: '#778094', fontSize: 11, fontWeight: '600' }, label: { color: colors.text, fontSize: 12, fontWeight: '600', lineHeight: 18 }, muted: { color: '#858C9E', fontSize: 11, lineHeight: 17 } });
