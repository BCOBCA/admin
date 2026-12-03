import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { AlertCircle, ArrowDown, ArrowUp, Coins, Package, RefreshCw, ShoppingCart, Store, UsersRound, Wallet } from 'lucide-react-native';
import { api } from '../services/api';
import { dashboardDateRange, dashboardRequestRange, decodeDashboard, money, number, type Dashboard, type DateRange, type Metric, type Preset } from '../features/dashboard';
import { DateRangePicker } from '../components/dashboard/DateRangePicker';
import { RevenueChart, StatusChart } from '../components/dashboard/DashboardCharts';
import { TopProducts } from '../components/dashboard/DashboardTables';
import { DashboardTasks } from '../components/dashboard/DashboardTasks';

const metricDefinitions = [
  { key: 'totalUsers', title: 'Tổng người dùng', Icon: UsersRound, color: '#EB2836', background: '#FFEDEF', type: 'snapshot' },
  { key: 'totalStores', title: 'Tổng cửa hàng', Icon: Store, color: '#EF8D14', background: '#FFF4E5', type: 'snapshot' },
  { key: 'totalProducts', title: 'Tổng sản phẩm', Icon: Package, color: '#A155F1', background: '#F6EEFF', type: 'snapshot' },
  { key: 'orders', title: 'Tổng đơn hàng', Icon: ShoppingCart, color: '#EB2836', background: '#FFEDEF', type: 'number' },
  { key: 'gmv', title: 'Giá trị giao dịch (GMV)', Icon: Coins, color: '#25B661', background: '#EAF9EF', type: 'money' },
  { key: 'platformRevenue', title: 'Doanh thu của sàn', Icon: Wallet, color: '#EB2836', background: '#FFEDEF', type: 'money' },
] as const;

function MetricCard({ definition, metric, columns, loading, cardWidth }: { definition: typeof metricDefinitions[number]; metric?: Metric; columns: number; loading: boolean; cardWidth: number }) {
  const { Icon } = definition;
  const change = metric?.changePercent;
  const good = change != null && change >= 0;
  return <View style={[styles.metricCard, { width: `${(100 - (columns - 1) * 1.2) / columns}%` }]}>
    <View style={[styles.metricIcon, { backgroundColor: definition.background }]}><Icon size={19} color={definition.color} strokeWidth={1.9} /></View>
    <View style={styles.metricBody}>
      <Text numberOfLines={2} style={styles.metricTitle}>{definition.title}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.metricValue, definition.type === 'money' && { fontSize: Math.min(21, Math.max(12, (cardWidth - 58) / 8)) }]}>{!metric ? '—' : definition.type === 'money' ? money(metric.value) : number(metric.value)}</Text>
      {change != null ? <View style={styles.change}><View style={styles.changeValue}>{change >= 0 ? <ArrowUp size={11} color={good ? '#299A4F' : '#E22A38'} strokeWidth={3} /> : <ArrowDown size={11} color={good ? '#299A4F' : '#E22A38'} strokeWidth={3} />}<Text style={[styles.changeText, { color: good ? '#299A4F' : '#E22A38' }]}>{change > 0 ? '+' : ''}{number(change, 1)}%</Text></View><Text style={styles.comparison}>so với kỳ trước</Text></View> : <Text style={styles.snapshot}>{!metric ? loading ? 'Đang tải dữ liệu' : 'Chưa có dữ liệu' : definition.type === 'snapshot' ? 'Tổng hiện tại' : 'Chưa có kỳ so sánh'}</Text>}
    </View>
  </View>;
}

export default function OverviewScreen() {
  const { width } = useWindowDimensions();
  const available = width - (width >= 900 ? 216 : 0) - (width < 600 ? 28 : 40);
  const columns = available >= 900 ? 6 : available >= 600 ? 3 : 2;
  const desktop = available >= 960;
  const [range, setRange] = useState<DateRange>(() => dashboardDateRange('thisMonth'));
  const [preset, setPreset] = useState<Preset>('thisMonth');
  const requestRange = dashboardRequestRange(range);
  const requestFrom = requestRange?.from, requestTo = requestRange?.to;
  const [data, setData] = useState<Dashboard | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!requestFrom || !requestTo) return;
    let active = true;
    void api.get(`/admin/dashboard?from=${requestFrom}&to=${requestTo}`).then(decodeDashboard).then(result => {
      if (result.from !== requestFrom || result.to !== requestTo) throw new Error('Khoảng thời gian trả về không khớp. Vui lòng thử lại.');
      if (active) setData(result);
    }).catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Không thể tải tổng quan.'); }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [requestFrom, requestTo, reload]);
  const refresh = () => { setBusy(true); setError(''); setData(null); setReload(value => value + 1); };
  const changeRange = (next: DateRange, nextPreset: Preset) => { setRange(nextPreset === 'thisMonth' ? dashboardDateRange('thisMonth') : next); setPreset(nextPreset); refresh(); };
  const openOrders = (extra: Record<string, string> = {}) => router.push({ pathname: '/orders', params: { ...requestRange, ...extra } });
  const openProducts = (id?: string) => router.push({ pathname: '/products', params: id ? { productId: id } : {} });
  const openTask = (key: string) => {
    if (key === 'stores') router.push({ pathname: '/stores', params: { dashboardStatus: 'pending' } });
    else if (key === 'support') router.push({ pathname: '/support', params: { status: 'OPEN' } });
  };
  return <ScrollView showsVerticalScrollIndicator={false} style={styles.page} contentContainerStyle={[styles.pageContent, width < 600 && styles.mobilePage]}>
    <View style={styles.pageHeading}><View style={styles.intro}><View style={styles.headingBar} /><View style={styles.headingCopy}><Text role="heading" aria-level={1} style={styles.heading}>Tổng quan hệ thống</Text><Text style={styles.subtitle}>Theo dõi tổng quan hoạt động, vận hành và các chỉ số quan trọng của toàn sàn.</Text></View></View>
      <DateRangePicker range={range} preset={preset} maxDate={dashboardDateRange('thisMonth').to} onChange={changeRange} />
    </View>
    <View style={styles.metrics}>{metricDefinitions.map(definition => <MetricCard key={definition.key} definition={definition} metric={data?.[definition.key]} columns={columns} loading={busy && !!requestRange} cardWidth={available * (1 - (columns - 1) * 0.012) / columns} />)}</View>
    {!requestRange ? <View style={styles.loading}><Text style={styles.loadingText}>K? b?o c?o ch?a b?t ??u</Text></View> : error ? <View role="alert" style={styles.errorBox}><AlertCircle size={24} color="#D52B39" /><View style={styles.errorCopy}><Text style={styles.errorTitle}>Không thể tải tổng quan</Text><Text style={styles.errorText}>{error}</Text></View><Pressable accessibilityRole="button" onPress={refresh} style={styles.retry}><RefreshCw size={15} color="#D52B39" /><Text style={styles.retryText}>Thử lại</Text></Pressable></View>
      : busy ? <View style={styles.loading} accessibilityLiveRegion="polite"><ActivityIndicator color="#E82A38" /><Text style={styles.loadingText}>Đang cập nhật tổng quan hệ thống…</Text></View>
        : data && <View style={styles.mobilePanels}>
          <View style={desktop ? styles.panels : styles.mobilePanels}>
            <View style={desktop ? styles.chartColumn : undefined}><RevenueChart key={`${range.from}-${range.to}`} daily={data.tradingDaily} style={desktop && styles.fillPanel} /></View>
            <View style={desktop ? styles.sideColumn : undefined}><StatusChart statuses={data.statuses} onSelect={key => openOrders({ statusGroup: key })} style={desktop && styles.fillPanel} /></View>
          </View>
          <View style={desktop ? styles.panels : styles.mobilePanels}>
            <View style={desktop ? styles.mainColumn : undefined}><DashboardTasks tasks={data.tasks} onSelect={openTask} style={desktop && styles.fillPanel} /></View>
            <View style={desktop ? styles.storeColumn : undefined}><StatusChart title="Trạng thái cửa hàng" caption="Cửa hàng" statuses={data.storeStatuses} palette={{ active: '#53C77C', pending: '#FFAD1F', inactive: '#F21D2F' }} onSelect={key => router.push({ pathname: '/stores', params: { dashboardStatus: key } })} style={desktop && styles.fillPanel} /></View>
            <View style={desktop ? styles.productsColumn : undefined}><TopProducts products={data.topProducts.slice(0, 3)} onAll={() => openProducts()} onSelect={openProducts} style={desktop && styles.fillPanel} /></View>
          </View>
        </View>}

    {!busy && !error && requestRange && <View style={styles.bottomNote}><Text style={styles.bottomNoteText}>Thống kê theo giờ Việt Nam (GMT+7).</Text><Pressable accessibilityRole="button" accessibilityLabel="Làm mới tổng quan" onPress={refresh} style={styles.refresh}><RefreshCw size={12} color="#97919F" /><Text style={styles.bottomNoteText}>Làm mới dữ liệu</Text></Pressable></View>}
  </ScrollView>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8F7FA' },
  pageContent: { width: '100%', maxWidth: 1800, alignSelf: 'center', padding: 20, gap: 16 },
  mobilePage: { padding: 14 },
  pageHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 20, rowGap: 16, marginBottom: 2 },
  intro: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 },
  headingBar: { width: 4, height: 36, backgroundColor: '#F52636', borderRadius: 3 },
  headingCopy: { flexShrink: 1, gap: 5 },
  heading: { fontSize: 21, fontWeight: '700', color: '#1F1F27', letterSpacing: -0.5 },
  subtitle: { fontSize: 11, lineHeight: 17, color: '#7E7A89' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', columnGap: '1.2%', rowGap: 12 },
  metricCard: { minHeight: 106, padding: 12, borderRadius: 15, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F0EDF2', flexDirection: 'row', alignItems: 'flex-start', gap: 10, boxShadow: '0px 4px 18px rgba(48, 27, 47, 0.035)' },
  metricIcon: { position: 'absolute', left: 12, top: 14, width: 34, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center' },
  metricBody: { flex: 1, minWidth: 0, gap: 4, marginLeft: 43 },
  metricTitle: { fontSize: 11, lineHeight: 15, color: '#73707D', minHeight: 15 },
  metricValue: { fontSize: 21, lineHeight: 26, color: '#222129', fontWeight: '800', letterSpacing: -0.5 },
  change: { gap: 3 },
  changeValue: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  changeText: { fontSize: 10, fontWeight: '600' },
  comparison: { fontSize: 9, color: '#A09AA8' },
  snapshot: { fontSize: 9, lineHeight: 14, color: '#A09AA8' },
  panels: { flexDirection: 'row', alignItems: 'stretch', gap: 12 },
  mobilePanels: { gap: 16 },
  mainColumn: { flex: 1.6, minWidth: 0 },
  chartColumn: { flex: 2.6, minWidth: 0 },
  sideColumn: { flex: 1, minWidth: 0 },
  storeColumn: { flex: .9, minWidth: 0 },
  productsColumn: { flex: 1.1, minWidth: 0 },
  fillPanel: { flex: 1 },
  loading: { minHeight: 350, alignItems: 'center', justifyContent: 'center', gap: 14 },
  loadingText: { color: '#8B8395', fontSize: 13 },
  errorBox: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 14, backgroundColor: '#FFF2F3', borderWidth: 1, borderColor: '#FFD9DE', borderRadius: 14, padding: 20 },
  errorCopy: { flex: 1, minWidth: 150, gap: 6 },
  errorTitle: { fontSize: 14, fontWeight: '600', color: '#B92A39' },
  errorText: { fontSize: 12, lineHeight: 19, color: '#A95362' },
  retry: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#FFFFFF', paddingHorizontal: 14, borderRadius: 8 },
  retryText: { fontSize: 12, color: '#D52B39', fontWeight: '600' },
  bottomNote: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  bottomNoteText: { fontSize: 10, color: '#A19BA9' },
  refresh: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 32 },
});
