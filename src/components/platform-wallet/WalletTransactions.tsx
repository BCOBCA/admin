import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ArrowLeftRight, ChevronLeft, ChevronRight, Search } from 'lucide-react-native';
import { type DateRange, money } from '../../features/dashboard';
import { readWalletHistory, walletTypeLabels, type WalletRow } from '../../features/platform-wallet';
import { useFinanceOverview } from '../../features/useFinanceOverview';
import { StoreSelect } from '../stores/StoreControls';
import { colors } from '../../theme';
import { WalletCard, green, amber, w } from './WalletUI';

export function WalletTypeBadge({ type }: { type: string }) {
  const color = type === 'INCOME' || type === 'RELEASE' ? green : type === 'HOLD' ? amber : colors.primary;
  return <View style={[w.badge, { backgroundColor: color + '12' }]}><Text style={[w.badgeText, { color }]}>{walletTypeLabels[type] ?? type}</Text></View>;
}
export function WalletRows({ rows, onSelect }: { rows: WalletRow[]; onSelect: (row: WalletRow) => void }) {
  if (!rows.length) return <View style={w.empty}><ArrowLeftRight size={28} color="#C5C7D2" /><Text style={w.strong}>Chưa có giao dịch</Text><Text style={w.emptyText}>Giao dịch sẽ xuất hiện sau khi được ghi nhận.</Text></View>;
  return <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ flexGrow: 1 }}><View style={{ minWidth: 900, flex: 1 }}>
    <View style={[w.tableRow, w.tableHead]}>{[['Mã giao dịch', 120], ['Thời gian', 125], ['Loại', 90], ['Nội dung', 0], ['Số tiền', 110], ['Trạng thái', 100]].map(([label, width]) => <Text key={label} style={[w.tableText, { fontWeight: '600', ...(width ? { width: Number(width) } : { flex: 1, minWidth: 140 }) }]}>{label}</Text>)}<View style={{ width: 15 }} /></View>
    {rows.map(row => <Pressable key={`${row.id}/${row.type}`} accessibilityRole="button" accessibilityLabel={`Xem giao dịch ${row.description}, ${money(row.amount)}`} onPress={() => onSelect(row)} style={({ pressed }) => [w.tableRow, pressed && { backgroundColor: colors.primarySoft }]}>
      <Text numberOfLines={1} style={[w.tableText, { width: 120, color: colors.muted }]}>GD-{row.id.slice(0, 8).toUpperCase()}</Text>
      <Text style={[w.tableText, { width: 125 }]}>{new Date(row.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text>
      <View style={{ width: 90 }}><WalletTypeBadge type={row.type} /></View>
      <Text numberOfLines={2} style={[w.tableText, { flex: 1, minWidth: 140 }]}>{row.description}</Text>
      <Text style={[w.tableText, { width: 110, textAlign: 'right', fontWeight: '700', color: row.type === 'HOLD' ? amber : row.amount >= 0 ? green : colors.primary }]}>{row.amount > 0 ? '+' : ''}{money(row.amount)}</Text>
      <View style={{ width: 100 }}><View style={[w.badge, { backgroundColor: row.type === 'HOLD' ? '#FFF5DF' : '#ECF7EF' }]}><Text style={[w.badgeText, { color: row.type === 'HOLD' ? amber : green }]}>{row.type === 'HOLD' ? 'Đã giữ ngân sách' : 'Đã ghi nhận'}</Text></View></View>
      <ChevronRight size={14} color={colors.muted} />
    </Pressable>)}
  </View></ScrollView>;
}
export function WalletHistoryPanel({ range, revision, onSelect }: { range: DateRange; revision: number; onSelect: (row: WalletRow) => void }) {
  const [type, setType] = useState('ALL'), [search, setSearch] = useState(''), [applied, setApplied] = useState(''), [page, setPage] = useState(1);
  const query = new URLSearchParams({ from: range.from, to: range.to, type, search: applied, page: String(page), pageSize: '20' });
  const state = useFinanceOverview(`/admin/platform-wallet/transactions?${query}`, readWalletHistory, revision);
  return <WalletCard title="Lịch sử giao dịch" Icon={ArrowLeftRight}>
    <View style={[w.between, { padding: 14, paddingTop: 0 }]}><View style={[w.row, { flex: 1, minWidth: 200 }]}><TextInput accessibilityLabel="Tìm giao dịch ví sàn" placeholder="Tìm nội dung, mã tham chiếu…" value={search} onChangeText={setSearch} onSubmitEditing={() => { setApplied(search); setPage(1); }} style={[w.input, { flex: 1 }]} /><Pressable accessibilityRole="button" accessibilityLabel="Tìm giao dịch" onPress={() => { setApplied(search); setPage(1); }} style={{ padding: 10 }}><Search size={18} color={colors.primary} /></Pressable></View><StoreSelect label="" value={type} options={[{ key: 'ALL', label: 'Tất cả giao dịch' }, ...Object.entries(walletTypeLabels).map(([key, label]) => ({ key, label }))]} onChange={value => { setType(value); setPage(1); }} /></View>
    {state.loading ? <View style={w.empty}><Text style={w.label}>Đang tải giao dịch…</Text></View> : state.error ? <View style={w.empty}><Text role="alert" style={w.error}>{state.error}</Text></View> : state.data && <><WalletRows rows={state.data.items} onSelect={onSelect} /><View style={w.pager}><Text style={w.label}>{state.data.totalItems} giao dịch · Trang {page}</Text><View style={w.row}><Pressable accessibilityRole="button" accessibilityLabel="Trang trước" disabled={page === 1} onPress={() => setPage(p => p - 1)} style={{ padding: 10, opacity: page === 1 ? .3 : 1 }}><ChevronLeft size={18} color={colors.text} /></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Trang sau" disabled={page * 20 >= state.data.totalItems} onPress={() => setPage(p => p + 1)} style={{ padding: 10, opacity: page * 20 >= state.data.totalItems ? .3 : 1 }}><ChevronRight size={18} color={colors.text} /></Pressable></View></View></>}
  </WalletCard>;
}
