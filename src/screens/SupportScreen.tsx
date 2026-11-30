import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { CheckCircle2, Clock3, Headphones, Inbox, List, RefreshCw, RotateCcw, Search } from 'lucide-react-native';
import { dateRange, number, type DateRange, type Preset } from '../features/dashboard';
import { feedbackCode, initialSupportFilters, supportQuery, type SupportFilters } from '../features/support';
import { useSupport } from '../features/useSupport';
import { SupportTable } from '../components/support/SupportTable';
import { SupportDetail } from '../components/support/SupportDetail';
import { DateRangePicker } from '../components/dashboard/DateRangePicker';
import { StoreSelect, ui } from '../components/stores/StoreControls';
import { colors } from '../theme';

const tabs = [{ key: 'all', label: 'Tất cả', Icon: List }, { key: 'OPEN', label: 'Chưa xử lý', Icon: Clock3 }, { key: 'RESOLVED', label: 'Đã phản hồi', Icon: CheckCircle2 }] as const;
export default function SupportScreen() {
  const { width } = useWindowDimensions();
  const wide = width >= 1200;
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const [filters, setFilters] = useState(initialSupportFilters);
  const [search, setSearch] = useState('');
  const [range, setRange] = useState<DateRange | null>(null);
  const [period, setPeriod] = useState('all');
  const [preset, setPreset] = useState<Preset>('month');
  const [selected, setSelected] = useState<string | null | undefined>(undefined);
  const [notice, setNotice] = useState('');
  const state = useSupport(supportQuery(filters, range));
  const data = state.data;
  const summary = data?.summary;
  const item = selected === null ? null : selected ? data?.items.find(row => row.id === selected) ?? (wide ? data?.items[0] : null) : wide ? data?.items[0] : null;
  const filter = (patch: Partial<SupportFilters>) => { setFilters(old => ({ ...old, ...patch, page: patch.page ?? 1 })); setSelected(undefined); setNotice(''); };
  useEffect(() => {
    if (search.trim() === filters.search) return;
    const timer = setTimeout(() => { setFilters(old => ({ ...old, search: search.trim(), page: 1 })); setSelected(undefined); }, 300);
    return () => clearTimeout(timer);
  }, [search, filters.search]);
  const setDates = (next: DateRange, nextPreset: Preset) => { setRange(next); setPreset(nextPreset); filter({}); };
  const cards = [
    { key: 'total', title: 'Tổng yêu cầu', Icon: Inbox, color: colors.primary, background: '#FFF2F2', status: 'all' },
    { key: 'open', title: 'Chưa xử lý', Icon: Clock3, color: '#EF675B', background: '#FFF5F3', status: 'OPEN' },
    { key: 'resolved', title: 'Đã phản hồi', Icon: CheckCircle2, color: '#23A356', background: '#F0FAF3', status: 'RESOLVED' },
  ] as const;
  return <ScrollView ref={scroll} style={s.page} showsVerticalScrollIndicator={false} contentContainerStyle={[s.content, width < 600 && { padding: 14 }]} keyboardShouldPersistTaps="handled">
    {!!notice && <Text accessibilityLiveRegion="polite" style={s.notice}>{notice}</Text>}
    <View style={[s.layout, !wide && s.stacked]}>
      {(wide || !item) && <View style={s.list}>
        <View style={s.heading}><Headphones size={24} color={colors.primary} /><View style={{ flex: 1 }}><Text role="heading" aria-level={1} style={s.title}>Hỗ trợ người dùng</Text><Text style={s.subtitle}>Tiếp nhận, xem và phản hồi các yêu cầu hỗ trợ, góp ý từ người dùng.</Text></View></View>
        <View style={s.cards}>{cards.map(card => <Pressable key={card.key} accessibilityRole="button" accessibilityLabel={`Lọc ${card.title}`} onPress={() => filter({ status: card.status })} style={[s.card, { backgroundColor: card.background }]}><View style={[s.cardIcon, { backgroundColor: card.key === 'resolved' ? '#DFF6E7' : '#FFE6E4' }]}><card.Icon size={21} color={card.color} strokeWidth={1.7} /></View><View style={{ flex: 1, gap: 5 }}><Text style={s.cardLabel}>{card.title}</Text><Text style={s.cardValue}>{summary ? number(summary[card.key]) : '—'}</Text></View></Pressable>)}</View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabs}>{tabs.map(tab => <Pressable key={tab.key} accessibilityRole="tab" accessibilityState={{ selected: filters.status === tab.key }} onPress={() => filter({ status: tab.key })} style={[s.tab, filters.status === tab.key && s.activeTab]}><tab.Icon size={14} color={filters.status === tab.key ? colors.primary : '#8B7F96'} /><Text style={[s.tabText, filters.status === tab.key && s.activeText]}>{tab.label} ({summary ? number(tab.key === 'all' ? summary.total : tab.key === 'OPEN' ? summary.open : summary.resolved) : '—'})</Text></Pressable>)}</ScrollView>
        <View style={s.filters}>
          <View style={[s.field, s.searchField]}><Text style={s.fieldLabel}>Tìm kiếm</Text><View style={s.search}><Search size={14} color="#A498AD" /><TextInput accessibilityLabel="Tìm mã yêu cầu hoặc nội dung" placeholder="Tìm theo mã yêu cầu, nội dung…" placeholderTextColor="#A498AD" value={search} onChangeText={setSearch} maxLength={200} style={s.searchInput} onSubmitEditing={() => filter({ search: search.trim() })} /></View></View>
          <View style={s.field}><Text style={s.fieldLabel}>Chủ đề</Text><StoreSelect label="" value={filters.subject} options={[{ key: '', label: 'Tất cả chủ đề' }, ...(data?.subjects ?? []).map(subject => ({ key: subject, label: subject }))]} onChange={subject => filter({ subject })} /></View>
          <View style={s.field}><Text style={s.fieldLabel}>Trạng thái</Text><StoreSelect label="" value={filters.status} options={[{ key: 'all', label: 'Tất cả trạng thái' }, { key: 'OPEN', label: 'Chưa xử lý' }, { key: 'RESOLVED', label: 'Đã phản hồi' }]} onChange={status => filter({ status: status as SupportFilters['status'] })} /></View>
          <View style={s.field}><Text style={s.fieldLabel}>Thời gian gửi</Text><StoreSelect label="" value={period} options={[{ key: 'all', label: 'Tất cả thời gian' }, { key: 'today', label: 'Hôm nay' }, { key: 'week', label: '7 ngày qua' }, { key: 'month', label: '30 ngày qua' }, { key: 'custom', label: 'Chọn khoảng ngày' }]} onChange={value => { setPeriod(value); if (value === 'all') setRange(null); else { const next = value === 'custom' ? 'month' : value as Preset; setRange(dateRange(next)); setPreset(next); } filter({}); }} /></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Đặt lại bộ lọc hỗ trợ" onPress={() => { setSearch(''); setFilters(initialSupportFilters); setRange(null); setPeriod('all'); setSelected(undefined); setNotice(''); }} style={s.reset}><RotateCcw size={14} color={colors.primary} /></Pressable>
        </View>
        {period === 'custom' && range && <DateRangePicker range={range} preset={preset} onChange={setDates} />}
        <View style={[ui.panel, s.table]}>{state.busy ? <View style={ui.empty}><ActivityIndicator color={colors.primary} /><Text style={ui.muted}>Đang tải yêu cầu hỗ trợ…</Text></View> : state.error ? <View style={ui.empty}><Text role="alert" style={ui.error}>{state.error}</Text><Pressable accessibilityRole="button" onPress={state.refresh} style={ui.secondary}><RefreshCw size={14} color={colors.primary} /><Text style={ui.bodyText}>Thử lại</Text></Pressable></View> : data && <SupportTable data={data} selected={item?.id} compact={!wide && width < 700} onSelect={id => { setSelected(id); setNotice(''); if (!wide) scroll.current?.scrollTo({ y: 0, animated: false }); }} onPage={page => filter({ page })} />}</View>
      </View>}
      {item && <View style={[s.detail, wide && s.wideDetail]}><SupportDetail key={`${item.id}:${item.adminResponse}`} item={item} onClose={() => setSelected(null)} onReplied={() => { setNotice(`Đã gửi phản hồi cho yêu cầu ${feedbackCode(item.id)}.`); state.refresh(); }} /></View>}
    </View>
  </ScrollView>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8F7FA' }, content: { padding: 24, paddingBottom: 40, gap: 16 }, layout: { flexDirection: 'row', alignItems: 'flex-start', gap: 20 }, stacked: { flexDirection: 'column' }, list: { flex: 1, width: '100%', minWidth: 0, gap: 16 }, detail: { width: '100%', minWidth: 0 }, wideDetail: { width: 380, flexShrink: 0 }, heading: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' }, title: { fontSize: 23, lineHeight: 30, fontWeight: '700', color: '#302538', letterSpacing: -.4 }, subtitle: { fontSize: 11, lineHeight: 18, color: '#94879F', marginTop: 4 }, cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, card: { flex: 1, flexBasis: 145, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, borderRadius: 9, borderWidth: 1, borderColor: '#EEE7F0' }, cardIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }, cardLabel: { fontSize: 11, color: '#65596F', lineHeight: 17 }, cardValue: { fontSize: 23, fontWeight: '700', color: '#2C2235' }, tabs: { gap: 10, borderBottomWidth: 1, borderBottomColor: '#E9E2ED' }, tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, minHeight: 42, borderBottomWidth: 2, borderBottomColor: 'transparent' }, activeTab: { borderBottomColor: colors.primary }, tabText: { fontSize: 11, color: '#877A94' }, activeText: { color: colors.primary, fontWeight: '600' }, filters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 9 }, field: { flex: 1, flexBasis: 110, minWidth: 0, gap: 7 }, searchField: { flexBasis: 175, flexGrow: 1.5 }, fieldLabel: { fontSize: 10, fontWeight: '500', color: '#73657F' }, search: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, gap: 7, borderRadius: 7, borderWidth: 1, borderColor: '#EDE9F0', backgroundColor: '#FFF', minHeight: 34 }, searchInput: { flex: 1, minWidth: 0, fontSize: 11, color: colors.text, minHeight: 32 }, reset: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft, borderRadius: 7 }, table: { overflow: 'hidden', borderRadius: 9 }, notice: { color: '#25894A', backgroundColor: '#EAF8EF', fontSize: 12, lineHeight: 19, padding: 12, borderRadius: 8 },
});
