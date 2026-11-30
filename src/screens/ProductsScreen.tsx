import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BarChart3, CircleAlert, Download, History, Package, RefreshCw, ShieldAlert, ShoppingCart, Star, Wallet } from 'lucide-react-native';
import { dateRange, money, number, type Preset } from '../features/dashboard';
import { initialProductFilters, priceError, productCsv, productQuery, type ProductFilters, type ProductRow } from '../features/products';
import { useProducts } from '../features/useProducts';
import { DateRangePicker } from '../components/dashboard/DateRangePicker';
import { ProductFilters as Filters } from '../components/products/ProductFilters';
import { ProductsTable } from '../components/products/ProductsTable';
import { StoreSelect, ui } from '../components/stores/StoreControls';
import { colors } from '../theme';

const tabs = [{ key: 'list', label: 'Danh sách sản phẩm', Icon: Package }, { key: 'performance', label: 'Hiệu quả bán hàng', Icon: BarChart3 }, { key: 'violations', label: 'Xử lý vi phạm', Icon: ShieldAlert }, { key: 'history', label: 'Lịch sử quản trị', Icon: History }] as const;
type Tab = typeof tabs[number]['key'];

export default function ProductsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [range, setRange] = useState(() => dateRange('month'));
  const [preset, setPreset] = useState<Preset>('month');
  const [draft, setDraft] = useState(initialProductFilters);
  const [filters, setFilters] = useState(initialProductFilters);
  const [filterError, setFilterError] = useState('');
  const [tab, setTab] = useState<Tab>('list');
  const [notice, setNotice] = useState('');
  const state = useProducts(productQuery(filters, range));
  const data = state.data;
  const summary = data?.summary;
  const update = (patch: Partial<ProductFilters>) => { setFilters(old => ({ ...old, ...patch })); setNotice(''); };
  const apply = () => {
    const error = priceError(draft.minPrice, draft.maxPrice);
    setFilterError(error);
    if (!error) update({ ...draft, sort: filters.sort, pageSize: filters.pageSize, page: 1 });
  };
  const reset = () => { setDraft(initialProductFilters); setFilters(initialProductFilters); setFilterError(''); setNotice(''); };
  const view = (row: ProductRow) => router.push({ pathname: '/products/[id]', params: { storeId: row.storeId, id: row.id, source: 'products' } });
  const exportPage = () => {
    if (Platform.OS !== 'web' || !data?.items.length) return;
    try {
      const url = URL.createObjectURL(new Blob([productCsv(data.items)], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = `san-pham-${range.from}-${range.to}-trang-${data.page}.csv`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice(`Đã xuất ${number(data.items.length)} sản phẩm trên trang hiện tại.`);
    } catch { setNotice('Không thể xuất báo cáo. Vui lòng thử lại.'); }
  };
  const metrics = [
    { title: 'Tổng sản phẩm', value: summary ? number(summary.total) : '—', note: 'Sản phẩm của các shop trên sàn', Icon: Package, color: colors.primary, background: colors.primarySoft },
    { title: 'Đã bán (kỳ)', value: summary ? number(summary.sold) : '—', note: 'Đơn hoàn tất trong kỳ', Icon: ShoppingCart, color: '#C44B46', background: '#FFF1EF' },
    { title: 'Doanh thu sản phẩm (kỳ)', value: summary ? money(summary.revenue) : '—', note: 'Loại trừ đơn đã hoàn tiền', Icon: Wallet, color: '#29935B', background: '#ECF8F0' },
    { title: 'Điểm đánh giá TB', value: summary?.rating != null ? `${number(summary.rating, 1)} / 5` : '—', note: 'Tất cả đánh giá đã hiển thị', Icon: Star, color: '#D39826', background: '#FFF7E6' },
    { title: 'Sản phẩm vi phạm', value: '—', note: 'Chưa có dữ liệu kiểm duyệt', Icon: ShieldAlert, color: colors.primary, background: colors.primarySoft },
  ];
  return <ScrollView style={s.page} showsVerticalScrollIndicator={false} contentContainerStyle={[s.content, width < 600 && { padding: 14 }]} keyboardShouldPersistTaps="handled">
    <View style={s.headingRow}><View style={s.intro}><View style={s.accent} /><View style={{ flex: 1 }}><Text role="heading" aria-level={1} style={s.heading}>Quản lý & Theo dõi sản phẩm</Text><Text style={s.subtitle}>Theo dõi, đánh giá hiệu quả và quản lý toàn bộ sản phẩm trên sàn.</Text></View></View><View style={s.controls}><DateRangePicker range={range} preset={preset} onChange={(next, nextPreset) => { setRange(next); setPreset(nextPreset); update({ page: 1 }); }} />{Platform.OS === 'web' && <Pressable accessibilityRole="button" disabled={state.busy || !data?.items.length} onPress={exportPage} style={[s.export, (state.busy || !data?.items.length) && { opacity: .45 }]}><Download size={15} color={colors.primary} /><Text style={s.exportText}>Xuất trang hiện tại</Text></Pressable>}</View></View>
    <View style={s.metrics}>{metrics.map(metric => <View key={metric.title} style={[ui.panel, s.metric, { flexBasis: width < 480 ? '100%' : width >= 1250 ? '18%' : width >= 700 ? '30%' : '46%' }]}><View style={[s.metricIcon, { backgroundColor: metric.background }]}><metric.Icon size={22} color={metric.color} strokeWidth={1.7} /></View><View style={{ flex: 1, gap: 6 }}><Text style={s.metricTitle}>{metric.title}</Text><Text style={s.metricValue}>{metric.value}</Text><Text style={s.metricNote}>{metric.note}</Text></View></View>)}</View>
    <View style={[ui.panel, s.tabsPanel]}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabs}>{tabs.map(item => <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: tab === item.key }} onPress={() => setTab(item.key)} style={[s.tab, tab === item.key && s.activeTab]}><item.Icon size={16} color={tab === item.key ? colors.primary : '#877E91'} /><Text style={[s.tabText, tab === item.key && s.activeText]}>{item.label}</Text></Pressable>)}</ScrollView></View>
    {(tab === 'list' || tab === 'performance') ? <>
      <Filters value={draft} data={data} error={filterError} onChange={patch => setDraft(old => ({ ...old, ...patch }))} onApply={apply} onReset={reset} />
      {!!notice && <Text accessibilityLiveRegion="polite" style={s.notice}>{notice}</Text>}
      <View style={[ui.panel, s.table]}><View style={s.tableHeading}><View style={{ gap: 5 }}><Text role="heading" aria-level={2} style={s.tableTitle}>{tab === 'performance' ? 'Hiệu quả bán hàng' : 'Danh sách sản phẩm'}{data ? ` (${number(data.totalItems)})` : ''}</Text><Text style={ui.muted}>{tab === 'performance' ? 'Số lượng và doanh thu từ đơn hoàn tất trong kỳ đã chọn.' : 'Theo dõi trạng thái, tồn kho và hoạt động bán hàng của từng shop.'}</Text></View><View style={s.controls}><Pressable accessibilityRole="button" accessibilityLabel="Tải lại sản phẩm" onPress={state.refresh} style={s.refresh}><RefreshCw size={14} color={colors.primary} /></Pressable><StoreSelect label="Sắp xếp" value={filters.sort} options={[{ key: 'newest', label: 'Ngày tạo (mới nhất)' }, { key: 'oldest', label: 'Ngày tạo (cũ nhất)' }, { key: 'priceAsc', label: 'Giá tăng dần' }, { key: 'priceDesc', label: 'Giá giảm dần' }, { key: 'sold', label: 'Bán nhiều nhất (kỳ)' }]} onChange={sort => update({ sort, page: 1 })} /></View></View>
        {state.busy ? <View style={ui.empty}><ActivityIndicator color={colors.primary} /><Text style={ui.muted}>Đang tải sản phẩm…</Text></View> : state.error ? <View style={ui.empty}><CircleAlert size={26} color={colors.primary} /><Text role="alert" style={ui.error}>{state.error}</Text><Pressable accessibilityRole="button" onPress={state.refresh} style={ui.secondary}><Text style={ui.bodyText}>Thử lại</Text></Pressable></View> : data && <ProductsTable data={data} performance={tab === 'performance'} onView={view} onPage={page => update({ page })} onSize={pageSize => update({ pageSize, page: 1 })} />}
      </View>
    </> : <View style={[ui.panel, s.unavailable]}>{tab === 'violations' ? <ShieldAlert size={34} color={colors.primary} /> : <History size={34} color={colors.primary} />}<Text style={s.tableTitle}>{tab === 'violations' ? 'Chưa có dữ liệu kiểm duyệt sản phẩm' : 'Chưa có lịch sử quản trị sản phẩm'}</Text><Text style={s.help}>{tab === 'violations' ? 'Hệ thống hiện chưa có luồng ghi nhận vi phạm và khóa sản phẩm riêng bởi admin. Trạng thái shop tạm ẩn sản phẩm không được tính là vi phạm.' : 'Lịch sử sẽ hiển thị khi hệ thống hỗ trợ ghi nhận các thao tác quản trị trên sản phẩm.'}</Text><Pressable accessibilityRole="button" onPress={() => setTab('list')} style={[ui.primary, { backgroundColor: colors.primary }]}><Text style={ui.primaryText}>Về danh sách sản phẩm</Text></Pressable></View>}
    <View style={s.footnote}><CircleAlert size={13} color="#948999" /><Text style={s.metricNote}>Tồn khả dụng chỉ tính phân loại đang hoạt động và đã trừ số lượng giữ cho đơn hàng.</Text></View>
  </ScrollView>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8F7FA' }, content: { padding: 28, gap: 20, paddingBottom: 40 }, headingRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 18 }, intro: { flexDirection: 'row', alignItems: 'center', gap: 12, flexGrow: 1, flexShrink: 1, minWidth: 0, flexBasis: 360 }, accent: { width: 4, height: 39, borderRadius: 3, backgroundColor: colors.primary }, heading: { fontSize: 23, fontWeight: '700', color: '#2D2434', letterSpacing: -.5 }, subtitle: { fontSize: 12, color: '#968B9D', marginTop: 6, lineHeight: 19 }, controls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, maxWidth: '100%', flexShrink: 1 },
  export: { flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 38, borderRadius: 7, borderWidth: 1, borderColor: '#E9E2EC', paddingHorizontal: 13, backgroundColor: '#FFF' }, exportText: { fontSize: 11, fontWeight: '600', color: colors.primary }, metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, metric: { flexGrow: 1, minWidth: 140, flexDirection: 'row', alignItems: 'flex-start', padding: 18, gap: 12, borderRadius: 10 }, metricIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, metricTitle: { fontSize: 11, color: '#877C90', lineHeight: 17 }, metricValue: { fontSize: 21, fontWeight: '700', color: '#302835', letterSpacing: -.5 }, metricNote: { fontSize: 10, color: '#9A8FA3', lineHeight: 16 },
  tabsPanel: { borderRadius: 10, overflow: 'hidden' }, tabs: { gap: 14, paddingHorizontal: 10 }, tab: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 53, paddingHorizontal: 18, borderBottomWidth: 2, borderBottomColor: 'transparent' }, activeTab: { borderBottomColor: colors.primary, backgroundColor: '#FFFAFA' }, tabText: { fontSize: 12, color: '#80758B', fontWeight: '500' }, activeText: { color: colors.primary, fontWeight: '600' }, table: { borderRadius: 10, overflow: 'hidden' }, tableHeading: { padding: 20, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }, tableTitle: { fontSize: 15, fontWeight: '700', color: '#342A3D' }, refresh: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 7, backgroundColor: colors.primarySoft }, unavailable: { alignItems: 'center', gap: 16, padding: 40, minHeight: 290 }, help: { maxWidth: 530, fontSize: 13, lineHeight: 22, color: colors.muted, textAlign: 'center' }, footnote: { flexDirection: 'row', alignItems: 'center', gap: 7 }, notice: { padding: 12, borderRadius: 8, backgroundColor: '#EBF8EF', color: '#268747', fontSize: 12 },
});
