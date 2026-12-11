import { useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, ChevronLeft } from 'lucide-react-native';
import { DateRangePicker } from '../components/dashboard/DateRangePicker';
import { FinanceCard } from '../components/finance-overview/FinanceOverviewUI';
import { CarrierAction, CarrierPaymentDialog, s } from '../components/carrier/CarrierPaymentDialog';
import { readCarrierMonthly, readCarrierRows, carrierToday, buildCarrierClosing, carrierRecordingHint, type CarrierKind, type CarrierMonthly } from '../features/carrier-reconciliation';
import { dateRange, money, validateRange, type DateRange, type Preset } from '../features/dashboard';
import { financeOverviewQuery } from '../features/finance-overview';
import { useFinanceOverview } from '../features/useFinanceOverview';
import { useCarrierRecording } from '../features/useCarrierRecording';
import { StoreDialog } from '../components/stores/StoreControls';
import { colors } from '../theme';
import { api } from '../services/api';
import { CarrierMonthlyBalances } from '../components/carrier/CarrierMonthlyBalances';
import { CarrierClosingDialog } from '../components/carrier/CarrierClosingDialog';

export default function CarrierReconciliationScreen() {
  const params=useLocalSearchParams<{from?:string;to?:string}>();
  const [range, setRange] = useState<DateRange>(() => typeof params.from==='string'&&typeof params.to==='string'&&!validateRange(params.from,params.to,carrierToday(),366)
    ? {from:params.from,to:params.to}:{ from: `${carrierToday().slice(0, 7)}-01`, to: carrierToday() });
  const [preset, setPreset] = useState<Preset>('custom');
  const [revision, setRevision] = useState(0), [notice, setNotice] = useState(''), [help, setHelp] = useState('');
  const [kind, setKind] = useState<CarrierKind | null>(null), [historyKind, setHistoryKind] = useState<CarrierKind>('cod');
  const [page, setPage] = useState(1), [dismissedPending, setDismissedPending] = useState(false);
  const [closing, setClosing] = useState<CarrierMonthly | null>(null), [closingBusy, setClosingBusy] = useState(false), [closingError, setClosingError] = useState('');
  const closeSending = useRef(false);
  const compact = useWindowDimensions().width < 650;
  const recording = useCarrierRecording(saved => {
    const day = carrierToday(new Date(String(saved.body[saved.kind === 'cod' ? 'receivedAt' : 'paidAt'])));
    if (day < range.from || day > range.to) { setRange({ from: `${day.slice(0, 7)}-01`, to: day }); setPreset('custom'); }
    setKind(null); setHistoryKind(saved.kind); setPage(1);
    setNotice('Đã ghi nhận giao dịch và trừ vào nợ kỳ đã chốt. Lịch sử hiển thị theo ngày thực nhận/trả tiền.');
    setRevision(value => value + 1);
  });
  const effectiveKind = kind ?? (!dismissedPending ? recording.attempt?.kind : null) ?? null;
  const period = useFinanceOverview('/admin/marketplace-finance/carrier-monthly-position', readCarrierMonthly, revision);
  const codHint=!period.loading&&!period.error?carrierRecordingHint(period.data,'cod'):null;
  const feeHint=!period.loading&&!period.error?carrierRecordingHint(period.data,'fee'):null;
  const history = useFinanceOverview(`/admin/marketplace-finance/records/${historyKind === 'cod' ? 'COD_TRANSFERS' : 'FEE_PAYMENTS'}?${financeOverviewQuery(range, page, '', historyKind === 'cod' ? 'CONFIRMED' : 'ALL')}`, readCarrierRows, revision);
  function open(value: CarrierKind) { recording.clearError(); setKind(value); setNotice(''); }
  async function closeMonth() {
    if (!closing?.nextCloseMonth || closeSending.current) return;
    closeSending.current = true; setClosingBusy(true); setClosingError('');
    try {
      const body = buildCarrierClosing(closing.nextCloseMonth, closing.closedMonth, closing.nextSnapshotCod, closing.nextSnapshotFees);
      const result = await api.request('/admin/marketplace-finance/carrier-monthly-closings', 'POST', body);
      if (!result || typeof result !== 'object' || !('month' in result) || result.month !== body.month) throw new Error('Chưa xác nhận được kết quả chốt. Thử lại cùng kỳ để kiểm tra.');
      setClosing(null); setNotice('Đã chốt kỳ GHN. Nợ cũ được chuyển tiếp; phát sinh tháng hiện tại vẫn được theo dõi riêng.'); setRevision(value => value + 1);
    } catch (e) { setClosingError(e instanceof Error ? e.message : 'Chưa chốt được kỳ GHN.'); }
    finally { closeSending.current = false; setClosingBusy(false); }
  }
  return <ScrollView style={styles.page} contentContainerStyle={[styles.container, compact && { padding: 12 }]}>
    <View style={{ gap: 14 }}>
      <View style={s.between}><View style={{ gap: 4, flexGrow: 1, flexShrink: 1, flexBasis: 280, minWidth: 0 }}><Pressable accessibilityRole="button" accessibilityLabel="Quay lại tổng quan tài chính" onPress={() => router.push('/finance')} style={styles.back}><ChevronLeft size={15} color={colors.muted} /><Text style={s.help}>Tổng quan tài chính</Text></Pressable><Text accessibilityRole="header" aria-level={1} style={styles.title}>Đối soát GHN</Text><Text style={s.help}>Theo dõi công nợ, chốt kỳ và ghi nhận giao dịch với GHN.</Text></View><CarrierAction title="Tải lại" disabled={recording.busy || closingBusy || period.loading} onPress={() => setRevision(value => value + 1)} /></View>
      {!!notice && <Text accessibilityRole="alert" style={styles.success}>{notice}</Text>}
      {!!recording.error && !effectiveKind && <Text accessibilityRole="alert" style={s.error}>{recording.error}</Text>}
      {!!recording.attempt && !effectiveKind && <View style={{ gap: 8 }}><Text style={s.help}>Có giao dịch chưa xác nhận kết quả. Tiếp tục giao dịch này trước khi ghi khoản mới.</Text><CarrierAction title="Tiếp tục giao dịch đang lưu" onPress={() => setKind(recording.attempt!.kind)} /></View>}
      <View style={styles.recordActions}>
        <View style={styles.recordAction}><View style={styles.recordHeading}><View style={styles.icon}><ArrowDownLeft size={18} color="#159558" /></View><View style={{ flex: 1, minWidth: 0, gap: 2 }}><Text style={s.section}>GHN đã chuyển COD</Text><Text style={s.help}>Tiền COD thực nhận vào tài khoản sàn.</Text></View></View><View style={s.actions}><CarrierAction fullWidth={compact} title="Ghi nhận COD" primary disabled={recording.busy || closingBusy || recording.blocked || !!recording.attempt || period.loading || !!period.error || !period.data?.closedMonth || (period.data?.closedCod ?? 0) <= 0} onPress={() => open('cod')} /></View>{!!codHint&&<Text style={s.help}>{codHint}</Text>}</View>
        <View style={styles.recordAction}><View style={styles.recordHeading}><View style={[styles.icon, { backgroundColor: '#FFF1F2' }]}><ArrowUpRight size={18} color="#D82F40" /></View><View style={{ flex: 1, minWidth: 0, gap: 2 }}><Text style={s.section}>Đã trả phí ship GHN</Text><Text style={s.help}>Phí đã thanh toán, kèm ảnh chứng từ.</Text></View></View><View style={s.actions}><CarrierAction fullWidth={compact} title="Ghi nhận phí ship" disabled={recording.busy || closingBusy || recording.blocked || !!recording.attempt || period.loading || !!period.error || !period.data?.closedMonth || (period.data?.closedFees ?? 0) <= 0} onPress={() => open('fee')} /></View>{!!feeHint&&<Text style={s.help}>{feeHint}</Text>}</View>
      </View>
      {period.loading ? <View style={styles.loading}><ActivityIndicator color={colors.primary} /><Text style={s.help}>Đang tải dữ liệu</Text></View> : period.error ? <View style={{ gap: 8 }}><Text accessibilityRole="alert" style={s.error}>{period.error}</Text><CarrierAction title="Thử tải lại công nợ" onPress={() => setRevision(value => value + 1)} /></View> : period.data && <CarrierMonthlyBalances data={period.data} disabled={recording.busy || recording.blocked || !!recording.attempt || closingBusy} onClose={() => { if (period.data) { setClosingError(''); setClosing(period.data); } }} onHelp={setHelp} />}
      <View style={s.between}><View style={{ gap: 4, flexGrow: 1, flexShrink: 1, flexBasis: 280, minWidth: 0 }}><Text style={s.section}>Tra cứu giao dịch ngân hàng</Text><Text style={s.help}>Lọc theo ngày thực nhận / trả tiền. Công nợ luôn hiển thị số hiện tại.</Text></View><DateRangePicker range={range} preset={preset} maxDate={carrierToday()} maxDays={93} presets={['today', 'yesterday', 'week', 'month', 'custom']} onChange={(next, value) => { const selected = value === 'custom' ? next : dateRange(value); setRange({ from: selected.from, to: selected.to > carrierToday() ? carrierToday() : selected.to }); setPreset(value); setPage(1); }} /></View>
      <FinanceCard title="Lịch sử đã ghi nhận" onHelp={setHelp}>
        <View style={s.actions}><CarrierAction title="COD đã nhận" primary={historyKind === 'cod'} onPress={() => { setHistoryKind('cod'); setPage(1); }} /><CarrierAction title="Phí ship đã trả" primary={historyKind === 'fee'} onPress={() => { setHistoryKind('fee'); setPage(1); }} /></View>
        <Text style={s.help}>Các giao dịch có ngày thực nhận/trả tiền thuộc khoảng báo cáo đang chọn.</Text>
        {history.loading ? <ActivityIndicator color={colors.primary} /> : history.error ? <View style={{ gap: 8 }}><Text accessibilityRole="alert" style={s.error}>{history.error}</Text><CarrierAction title="Thử tải lại lịch sử" onPress={() => setRevision(value => value + 1)} /></View> : <>
          {!history.data?.items.length && <Text style={[s.help, { paddingVertical: 20 }]}>Chưa có giao dịch trong khoảng thời gian này.</Text>}
          {history.data?.items.map(row => <View key={row.id} style={styles.historyRow}><View style={{ flex: 1, minWidth: 150, gap: 3 }}><Text selectable style={s.label}>{row.reference || row.code}</Text><Text style={s.help}>{new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(row.createdAt))} · {row.reason}</Text></View><Text style={s.section}>{money(row.amount)}</Text></View>)}
          <View style={s.between}><CarrierAction title="Trang trước" disabled={page <= 1} onPress={() => setPage(value => value - 1)} /><Text style={s.help}>Trang {page} · {history.data?.totalItems ?? 0} giao dịch</Text><CarrierAction title="Trang sau" disabled={page * (history.data?.pageSize ?? 10) >= (history.data?.totalItems ?? 0)} onPress={() => setPage(value => value + 1)} /></View>
        </>}
      </FinanceCard>
      {effectiveKind && <CarrierPaymentDialog key={effectiveKind} kind={effectiveKind} closedMonth={period.data?.closedMonth} remaining={effectiveKind === 'cod' ? period.data?.closedCod : period.data?.closedFees} pending={recording.attempt} busy={recording.busy} error={recording.error} onClose={() => { setKind(null); setDismissedPending(true); }} onConfirm={recording.submit} />}
      {closing && <CarrierClosingDialog data={closing} busy={closingBusy} error={closingError} onCancel={() => setClosing(null)} onConfirm={() => void closeMonth()} />}
      {!!help && <StoreDialog visible title="Giải thích số liệu" onClose={() => setHelp('')}><Text style={s.label}>{help}</Text></StoreDialog>}
    </View>
  </ScrollView>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F4F5FA' }, container: { width: '100%', maxWidth: 1300, alignSelf: 'center', padding: 20, paddingBottom: 32 },
  title: { color: colors.text, fontSize: 22, lineHeight: 30, fontWeight: '700' }, back: { flexDirection: 'row', gap: 4, alignItems: 'center', minHeight: 36, alignSelf: 'flex-start' },
  recordActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, recordAction: { flexGrow: 1, flexShrink: 1, flexBasis: 320, minWidth: 0, gap: 10, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E8EBF2', borderRadius: 10, padding: 12 },
  recordHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { backgroundColor: '#EAF8F1', padding: 8, borderRadius: 8 },
  historyRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#EBEDF3' }, loading: { minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: 12 }, success: { color: '#116A42', backgroundColor: '#EAF8F1', padding: 12, borderRadius: 8, fontSize: 13, lineHeight: 20 },
});
