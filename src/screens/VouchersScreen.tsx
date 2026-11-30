import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { CalendarDays, Filter, Layers, Plus, RefreshCw, RotateCcw, Search, Store, TicketPercent } from 'lucide-react-native';
import { addDays, vietnamToday, dateRange, number, type DateRange, type Preset } from '../features/dashboard';
import { initialVoucherFilters, readVoucherPage, voucherQuery, voucherStatusLabels, type VoucherFilters } from '../features/vouchers';
import { useVoucherRequest } from '../features/useVouchers';
import { VoucherTable } from '../components/vouchers/VoucherTable';
import { CreateVoucherForm } from '../components/vouchers/CreateVoucherForm';
import { VoucherDetailView } from '../components/vouchers/VoucherDetailView';
import { DateRangePicker } from '../components/dashboard/DateRangePicker';
import { StoreSelect, ui } from '../components/stores/StoreControls';
import { colors } from '../theme';

function readStores(value: unknown): { id: string; name: string }[] {
  if (!Array.isArray(value) || !value.every(s => s && typeof s.id === 'string' && typeof s.name === 'string')) throw new Error('Không tải được danh sách shop.');
  return value;
}
export default function VouchersScreen() {
  const { width } = useWindowDimensions();
  const [filters, setFilters] = useState(initialVoucherFilters);
  const [draft, setDraft] = useState(initialVoucherFilters);
  const [range, setRange] = useState<DateRange | null>(null);
  const [draftRange, setDraftRange] = useState<DateRange | null>(null);
  const [period, setPeriod] = useState('all');
  const [preset, setPreset] = useState<Preset>('month');
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState('');
  const state = useVoucherRequest(`/admin/vouchers?${voucherQuery(filters, range)}`, readVoucherPage, revision);
  const stores = useVoucherRequest('/admin/vouchers/stores', readStores, revision);
  const data = state.data;
  const stats = data?.statistics;
  const refresh = () => setRevision(value => value+1);
  const tab = (scope: VoucherFilters['scope']) => { const next = { ...initialVoucherFilters, scope }; setFilters(next); setDraft(next); setRange(null); setDraftRange(null); setPeriod('all'); setChecked(new Set()); setNotice(''); };
  const apply = () => { setFilters({ ...draft, scope: filters.scope, page: 1 }); setRange(draftRange); setChecked(new Set()); setNotice(''); };
  const reset = () => tab(filters.scope);
  const toggle = (id: string) => setChecked(old => { const next = new Set(old); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const toggleAll = () => { const items = data?.vouchers.items ?? []; setChecked(old => items.every(v => old.has(v.id)) ? new Set() : new Set(items.map(v => v.id))); };
  if (selected) return <VoucherDetailView id={selected} onBack={() => setSelected(null)} onMutated={() => { refresh(); setNotice('Đã vô hiệu hóa voucher.'); }} />;
  const summary = [
    { title: 'Đang diễn ra', value: stats?.active, Icon: TicketPercent, color: colors.primary, background: '#FFF2F2', iconBackground: '#FFE4E5' },
    { title: 'Sắp diễn ra', value: stats?.upcoming, Icon: CalendarDays, color: '#E6A01E', background: '#FFFBF1', iconBackground: '#FFF2CD' },
    { title: 'Lượt sử dụng (tổng)', value: stats?.used, Icon: Layers, color: '#2DA84D', background: '#F1FBF4', iconBackground: '#DFF7E5' },
  ];
  return <>
    <ScrollView style={s.page} showsVerticalScrollIndicator={false} contentContainerStyle={[s.content, width < 600 && { padding: 14 }]} keyboardShouldPersistTaps="handled">
      <View style={s.heading}><View style={s.intro}><TicketPercent size={27} color={colors.primary} /><View style={{ flex: 1 }}><Text role="heading" aria-level={1} style={s.title}>Quản lý Voucher</Text><Text style={s.subtitle}>Tạo và quản lý voucher của sàn, giám sát voucher do shop phát hành.</Text></View></View><Pressable accessibilityRole="button" onPress={() => setCreating(true)} style={[ui.primary,{ backgroundColor: colors.primary }]}><Plus size={16} color="#FFF" /><Text style={ui.primaryText}>Tạo voucher sàn</Text></Pressable></View>
      <View style={s.tabs}>{([{ scope: 'PLATFORM', label: 'Voucher của sàn', Icon: TicketPercent }, { scope: 'SHOP', label: 'Voucher của shop', Icon: Store }] as const).map(item => <Pressable key={item.scope} accessibilityRole="tab" accessibilityState={{ selected: filters.scope === item.scope }} onPress={() => tab(item.scope)} style={[s.tab, filters.scope === item.scope && s.activeTab]}><item.Icon size={16} color={filters.scope === item.scope ? colors.primary : '#94899D'} /><Text style={[s.tabText, filters.scope === item.scope && s.activeText]}>{item.label}</Text></Pressable>)}</View>
      <View style={s.summary}>{summary.map(card => <View key={card.title} style={[s.card,{ backgroundColor: card.background }]}><View style={[s.cardIcon,{ backgroundColor: card.iconBackground }]}><card.Icon size={23} color={card.color} strokeWidth={1.7} /></View><View style={{ gap: 5, flex: 1 }}><Text style={s.cardLabel}>{card.title}</Text><Text style={s.cardValue}>{card.value === undefined ? '—' : number(card.value)}</Text></View></View>)}</View>
      <View style={s.filters}>
        <View style={[s.field,s.searchField]}><Text style={s.filterLabel}>Tìm kiếm</Text><View style={s.search}><Search size={14} color="#A194AB" /><TextInput accessibilityLabel="Tìm mã hoặc tên voucher" value={draft.search} onChangeText={search => setDraft(old => ({ ...old, search }))} onSubmitEditing={apply} maxLength={200} placeholder={filters.scope === 'SHOP' ? 'Tìm theo mã, mô tả hoặc tên shop…' : 'Tìm theo mã, tên voucher…'} placeholderTextColor="#A194AB" style={s.searchInput} /></View></View>
        {filters.scope === 'SHOP' && <View style={s.field}><Text style={s.filterLabel}>Shop</Text><StoreSelect label="" value={draft.storeId} options={[{ key: '', label: 'Tất cả shop' }, ...(stores.data ?? []).map(shop => ({ key: shop.id, label: shop.name }))]} onChange={storeId => setDraft(old => ({ ...old, storeId }))} /></View>}
        <View style={s.field}><Text style={s.filterLabel}>Trạng thái</Text><StoreSelect label="" value={draft.status} options={[{ key: 'ALL', label: 'Tất cả trạng thái' }, ...Object.entries(voucherStatusLabels).map(([key,label]) => ({ key,label }))]} onChange={status => setDraft(old => ({ ...old, status }))} /></View>
        <View style={s.field}><Text style={s.filterLabel}>Thời gian áp dụng</Text><StoreSelect label="" value={period} options={[{ key: 'all', label: 'Tất cả thời gian' }, { key: 'today', label: 'Hôm nay' }, { key: 'week', label: '7 ngày qua' }, { key: 'month', label: '30 ngày qua' }, { key: 'custom', label: 'Chọn khoảng thời gian' }]} onChange={value => { setPeriod(value); if (value === 'all') setDraftRange(null); else { const next = value === 'custom' ? 'month' : value as Preset; setPreset(next); setDraftRange(dateRange(next)); } }} /></View>
        <View style={s.buttons}><Pressable accessibilityRole="button" onPress={reset} style={ui.select}><RotateCcw size={14} color="#8B7C98" /><Text style={ui.selectText}>Đặt lại</Text></Pressable><Pressable accessibilityRole="button" onPress={apply} style={[ui.primary,{ backgroundColor: colors.primary }]}><Filter size={14} color="#FFF" /><Text style={ui.primaryText}>Lọc</Text></Pressable></View>
      </View>
      {period === 'custom' && draftRange && <DateRangePicker maxDate={addDays(vietnamToday(), 730)} range={draftRange} preset={preset} onChange={(next,nextPreset) => { setDraftRange(next); setPreset(nextPreset); }} />}
      {filters.scope === 'SHOP' && !!stores.error && <View style={s.inline}><Text role="alert" style={ui.error}>{stores.error}</Text><Pressable accessibilityRole="button" onPress={refresh} style={ui.secondary}><Text style={ui.bodyText}>Thử lại</Text></Pressable></View>}
      {!!notice && <Text accessibilityLiveRegion="polite" style={s.notice}>{notice}</Text>}
      {!!checked.size && <View style={s.inline}><Text style={s.selectedText}>Đã chọn {checked.size} voucher</Text><Pressable accessibilityRole="button" onPress={() => setChecked(new Set())}><Text style={s.clear}>Bỏ chọn</Text></Pressable></View>}
      <View style={[ui.panel,s.table]}>{state.busy ? <View style={ui.empty}><ActivityIndicator color={colors.primary} /><Text style={ui.muted}>Đang tải voucher…</Text></View> : state.error ? <View style={ui.empty}><Text role="alert" style={ui.error}>{state.error}</Text><Pressable accessibilityRole="button" onPress={refresh} style={ui.secondary}><RefreshCw size={14} color={colors.primary} /><Text style={ui.bodyText}>Thử lại</Text></Pressable></View> : data && <VoucherTable page={data.vouchers} compact={width < 1100} selected={checked} onToggle={toggle} onToggleAll={toggleAll} onView={voucher => setSelected(voucher.id)} onPage={page => { setFilters(old => ({ ...old, page })); setChecked(new Set()); }} />}</View>
    </ScrollView>
    {creating && <CreateVoucherForm onClose={() => setCreating(false)} onCreated={() => { setCreating(false); tab('PLATFORM'); refresh(); setNotice('Đã tạo voucher sàn.'); }} />}
  </>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8F7FA' }, content: { padding: 26, gap: 20, paddingBottom: 40 }, heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }, intro: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, flexGrow: 1, flexShrink: 1, flexBasis: 380, minWidth: 0 }, title: { fontSize: 23, lineHeight: 30, fontWeight: '700', color: '#302537', letterSpacing: -.4 }, subtitle: { fontSize: 11, lineHeight: 18, color: '#93859D', marginTop: 4 }, tabs: { flexDirection: 'row', flexWrap: 'wrap', borderBottomWidth: 1, borderBottomColor: '#EAE4EF', gap: 12 }, tab: { minHeight: 43, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, borderBottomWidth: 2, borderBottomColor: 'transparent' }, activeTab: { borderBottomColor: colors.primary }, tabText: { fontSize: 12, color: '#81728E', fontWeight: '500' }, activeText: { color: colors.primary, fontWeight: '600' }, summary: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, card: { flex: 1, flexBasis: 210, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 16, padding: 19, borderWidth: 1, borderColor: '#EEE7F0', borderRadius: 10 }, cardIcon: { width: 45, height: 45, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }, cardLabel: { fontSize: 11, color: '#6C6078', lineHeight: 18 }, cardValue: { fontSize: 26, fontWeight: '700', color: '#302537' }, filters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 }, field: { flexGrow: 1, flexBasis: 160, minWidth: 0, gap: 8 }, searchField: { flexBasis: 280, flexGrow: 2 }, filterLabel: { fontSize: 10, fontWeight: '500', color: '#7A6B85' }, search: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, borderWidth: 1, borderColor: '#EDE9F0', borderRadius: 7, minHeight: 34, backgroundColor: '#FFF' }, searchInput: { flex: 1, minWidth: 0, minHeight: 32, fontSize: 11, color: colors.text }, buttons: { flexDirection: 'row', alignItems: 'center', gap: 9 }, table: { overflow: 'hidden', borderRadius: 9 }, inline: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }, selectedText: { fontSize: 11, color: '#84738F' }, clear: { fontSize: 11, fontWeight: '600', color: colors.primary }, notice: { fontSize: 12, lineHeight: 18, color: '#28854A', backgroundColor: '#EAF8EE', padding: 12, borderRadius: 7 },
});
