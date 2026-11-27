import { useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { ArrowUp, CheckCircle2, ChevronDown, Clock3, Filter, PauseCircle, Plus, RefreshCw, Search, Store } from 'lucide-react-native';
import { number } from '../features/dashboard';
import { statusLabels, type StoreInput, type StoreStatus } from '../features/stores';
import { useStoreManagement } from '../features/useStoreManagement';
import { api } from '../services/api';
import { StoreDialog, StoreSelect, ui } from '../components/stores/StoreControls';
import { StoresTable } from '../components/stores/StoresTable';
import { StoreDetailPanel, type StoreDetailTab } from '../components/stores/StoreDetailPanel';
import { StoreConfirm, StoreForm } from '../components/stores/StoreForms';
import { StoreDocumentView, type StoreDocument } from '../components/stores/StoreDocumentView';

type Dialog = 'create' | 'edit' | 'more' | 'activate' | 'suspend' | 'ban' | 'approve' | 'reject' | null;
export default function StoresScreen() {
  const params = useLocalSearchParams<{ dashboardStatus?: string; storeId?: string; tab?: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [detailView, setDetailView] = useState<{ id: string | null; tab: StoreDetailTab; expanded: boolean }>(() => ({ id: typeof params.storeId === 'string' ? params.storeId : null, tab: params.tab === 'products' || params.tab === 'orders' ? params.tab : 'overview', expanded: typeof params.storeId === 'string' && !!params.storeId }));
  const state = useStoreManagement(typeof params.dashboardStatus === 'string' ? params.dashboardStatus : undefined, false, detailView.expanded ? detailView.id ?? undefined : undefined);
  const [dialog, setDialog] = useState<Dialog>(null); const [saving, setSaving] = useState(false); const [actionError, setActionError] = useState(''); const [notice, setNotice] = useState('');
  const [file, setFile] = useState<StoreDocument | null>(null);
  const expanded = !!state.selected && detailView.id === state.selected && detailView.expanded;
  const detailTab = detailView.id === state.selected ? detailView.tab : 'overview';
  const pageScroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const listScrollY = useRef(0);
  const backToList = () => { select(null); requestAnimationFrame(() => pageScroll.current?.scrollTo({ y: listScrollY.current, animated: false })); };
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 4000); return () => clearTimeout(timer); }, [notice]);
  const detail = state.detail?.store.id === state.selected ? state.detail : null;
  const open = (next: Dialog) => { setActionError(''); setDialog(next); };
  const close = () => { if (!saving) { if (actionError) state.refresh(); setDialog(null); setActionError(''); } };
  const select = (id: string | null) => { setDetailView({ id, tab: 'overview', expanded: !!id }); state.setSelected(id); setNotice(''); if (id) requestAnimationFrame(() => pageScroll.current?.scrollTo({ y: 0, animated: false })); };
  const mutate = async (path: string, method: string, body: unknown) => {
    setSaving(true); setActionError('');
    try { await api.request(path, method, body); setDialog(null); setNotice('Đã cập nhật cửa hàng.'); state.refresh(); }
    catch (e) { setActionError(e instanceof Error ? e.message : 'Không thể cập nhật cửa hàng.'); }
    finally { setSaving(false); }
  };
  const save = (input: StoreInput) => { if (dialog === 'create') void mutate('/admin/stores', 'POST', input); else if (detail) void mutate(`/admin/stores/${detail.store.id}`, 'PUT', input); };
  const confirm = (reason: string) => {
    if (!detail) return;
    const base = `/admin/stores/${detail.store.id}`; const updatedAt = detail.store.updatedAt;
    if (dialog === 'ban') void mutate(`${base}/owner-suspension`, 'PUT', { reason, updatedAt });
    else if (dialog === 'activate' || dialog === 'suspend') void mutate(`${base}/status`, 'PUT', { active: dialog === 'activate', reason, updatedAt });
    else if (detail.verification) void mutate(`${base}/verification`, 'PUT', { verificationId: detail.verification.id, approved: dialog === 'approve', reason, updatedAt });
  };
  const detailContent = <>
    {state.detailBusy && <View style={styles.detailLoading}><ActivityIndicator size="small" color="#EB2A3B" /><Text style={ui.muted}>Đang tải chi tiết…</Text></View>}
    {state.detailError ? <View style={[ui.panel, styles.detailLoading]}><Text role="alert" style={ui.error}>{state.detailError}</Text><Pressable accessibilityRole="button" onPress={state.refresh} style={ui.secondary}><Text style={ui.bodyText}>Thử lại</Text></Pressable></View> : detail && <StoreDetailPanel key={detail.store.id} detail={detail} days={state.days} setDays={state.setDays} ordersRange={state.ordersRange} ordersPreset={state.ordersPreset} setOrdersRange={state.setOrdersRange} tab={detailTab} onTabChange={tab => setDetailView({ id: state.selected, tab, expanded })} expanded={expanded} onClose={backToList} onSectionPage={state.setSectionPage} onProduct={id => router.push(`/stores/${detail.store.id}/products/${id}`)} onOrder={id => router.push(`/stores/${detail.store.id}/orders/${id}`)} onEdit={() => open('edit')} onStatus={active => open(active ? 'activate' : 'suspend')} onSuspendOwner={() => open('ban')} onReview={approved => open(approved ? 'approve' : 'reject')} onDocument={setFile} onMore={() => open('more')} />}
    {!!actionError && !dialog && <Text role="alert" style={ui.error}>{actionError}</Text>}
  </>;
  const summary = state.summary;
  return <>
    <ScrollView ref={pageScroll} onScroll={event => { if (!expanded) listScrollY.current = event.nativeEvent.contentOffset.y; }} scrollEventThrottle={16} style={styles.page} showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, width < 600 && styles.mobile]} keyboardShouldPersistTaps="handled">
      {expanded ? <>
        {!!notice && <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>}
        {detailContent}
      </> : <>
      <View style={styles.headingRow}><View style={styles.intro}><View style={styles.accent} /><View style={{ flexShrink: 1 }}><Text role="heading" aria-level={1} style={styles.heading}>Quản lý cửa hàng</Text><Text style={styles.subtitle}>Quản lý, duyệt hồ sơ và giám sát hoạt động của tất cả cửa hàng trên sàn.</Text></View></View><Pressable accessibilityRole="button" onPress={() => open('create')} style={ui.primary}><Plus size={15} color="#FFF" /><Text style={ui.primaryText}>Tạo cửa hàng (nội bộ)</Text><ChevronDown size={12} color="#FFF" /></Pressable></View>
      <View style={styles.summary}>{([{ key: 'total', title: 'Tổng cửa hàng', Icon: Store, tone: '#F02B3E', background: '#FFF0F2' }, { key: 'pending', title: 'Hồ sơ chờ duyệt', Icon: Clock3, tone: '#F0A01D', background: '#FFF8E9' }, { key: 'active', title: 'Đang hoạt động', Icon: CheckCircle2, tone: '#28B263', background: '#EAF9F0' }, { key: 'inactive', title: 'Ngừng hoạt động', Icon: PauseCircle, tone: '#EF3347', background: '#FFF0F2' }] as const).map(card => <Pressable key={card.key} accessibilityRole="button" accessibilityLabel={`Lọc ${card.title}`} onPress={() => state.filter({ status: card.key === 'total' ? 'all' : card.key })} style={[ui.panel, styles.summaryCard, { width: width < 600 ? '48.8%' : '24%' }]}><View style={[styles.summaryIcon, { backgroundColor: card.background }]}><card.Icon size={23} color={card.tone} strokeWidth={1.7} /></View><View style={{ flex: 1, minWidth: 0, gap: 4 }}><Text style={styles.summaryTitle}>{card.title}</Text><Text style={styles.summaryValue}>{summary ? number(summary[card.key]) : '—'}</Text>{summary && (card.key === 'active' || card.key === 'inactive') && <Text style={ui.muted}>{number(summary.total ? summary[card.key]/summary.total*100 : 0,1)}%</Text>}{card.key === 'total' && summary?.growth != null && <View style={styles.growth}><ArrowUp size={10} color="#22A65A" /><Text style={styles.growthText}>{summary.growth > 0 ? '+' : ''}{number(summary.growth,1)}%</Text><Text style={styles.growthNote}>so với 7 ngày trước</Text></View>}</View></Pressable>)}</View>
      {!!state.summaryError && <View style={{ gap: 8 }}><Text role="alert" style={ui.error}>{state.summaryError}</Text><Pressable accessibilityRole="button" onPress={state.refresh} style={ui.secondary}><Text style={ui.bodyText}>Thử lại thống kê</Text></Pressable></View>}
      {!!notice && <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>}
      <View>
        <View style={[ui.panel, styles.listPanel]}>
          <View style={styles.tabs}>{(['all','pending','inactive'] as StoreStatus[]).map(key => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: state.filters.status === key }} onPress={() => state.filter({ status: key })} style={[styles.tab, state.filters.status === key && styles.tabSelected]}><Text style={[styles.tabText, state.filters.status === key && styles.tabTextSelected]}>{key === 'pending' ? 'Hồ sơ chờ duyệt' : statusLabels[key]}</Text></Pressable>)}</View>
          <View style={styles.filters}><View style={styles.search}><Search size={14} color="#9B90A5" /><TextInput accessibilityLabel="Tìm kiếm cửa hàng" placeholder="Tìm theo tên cửa hàng, chủ cửa hàng, số điện thoại…" placeholderTextColor="#ACA2B5" value={state.filters.search} onChangeText={search => state.filter({ search })} style={styles.searchInput} maxLength={200} /></View><StoreSelect label="Trạng thái" value={state.filters.status} options={Object.entries(statusLabels).map(([key,label]) => ({ key,label }))} onChange={status => state.filter({ status: status as StoreStatus })} /><StoreSelect label="Xác minh" value={state.filters.verification} options={[{ key: 'all', label: 'Tất cả' }, { key: 'verified', label: 'Đã xác minh' }, { key: 'unverified', label: 'Chưa xác minh' }]} onChange={verification => state.filter({ verification })} /><StoreSelect label="Ngày tham gia" value={state.filters.joined} options={[{ key: 'all', label: 'Tất cả' }, { key: 'week', label: '7 ngày qua' }, { key: 'month', label: '30 ngày qua' }]} onChange={joined => state.filter({ joined })} /><StoreSelect label="Sắp xếp" value={state.filters.sort} options={[{ key: 'newest', label: 'Mới nhất' }, { key: 'oldest', label: 'Cũ nhất' }, { key: 'name', label: 'Tên A–Z' }]} onChange={sort => state.filter({ sort })} /><Pressable accessibilityRole="button" accessibilityLabel="Xóa bộ lọc" onPress={() => state.filter({ search: '', status: 'all', verification: 'all', joined: 'all', sort: 'newest' })} style={ui.select}><Filter size={13} color="#80748D" /><Text style={ui.selectText}>Xóa lọc</Text></Pressable></View>
          {state.busy ? <View style={ui.empty}><ActivityIndicator color="#EB293D" /><Text style={ui.muted}>Đang tải cửa hàng…</Text></View> : state.error ? <View style={ui.empty}><Text role="alert" style={ui.error}>{state.error}</Text><Pressable accessibilityRole="button" onPress={state.refresh} style={ui.secondary}><RefreshCw size={15} color="#DD2E45" /><Text style={ui.bodyText}>Thử lại</Text></Pressable></View> : state.page && <StoresTable page={state.page} selected={state.selected} onSelect={select} onPage={page => state.filter({ page })} />}
        </View>
      </View>
      </>}
    </ScrollView>
    {dialog === 'create' || dialog === 'edit' && detail ? <StoreForm key={dialog === 'create' ? 'create' : detail!.store.updatedAt} store={dialog === 'edit' ? detail!.store : undefined} description={dialog === 'edit' ? detail!.description : ''} busy={saving} error={actionError} onSave={save} onClose={close} /> : dialog === 'more' && detail ? <StoreDialog visible title={`Thao tác với ${detail.store.name}`} onClose={close}><View style={{ gap: 10 }}><Pressable accessibilityRole="button" onPress={() => open('edit')} style={ui.secondary}><Text style={ui.bodyText}>Chỉnh sửa thông tin</Text></Pressable><Pressable accessibilityRole="button" disabled={detail.store.ownerSuspended} onPress={() => open(detail.store.active ? 'suspend' : 'activate')} style={ui.secondary}><Text style={ui.bodyText}>{detail.store.active ? 'Tạm dừng bán' : 'Mở lại cửa hàng'}</Text></Pressable></View></StoreDialog> : dialog && detail && ['activate','suspend','ban','approve','reject'].includes(dialog) ? <StoreConfirm key={dialog} title={{ activate: 'Mở lại cửa hàng', suspend: 'Tạm dừng bán', ban: 'Đình chỉ hoạt động', approve: 'Duyệt hồ sơ xác minh', reject: 'Từ chối hồ sơ xác minh' }[dialog as 'activate']} description={dialog === 'ban' ? `Khóa tài khoản ${detail.store.ownerName}, đăng xuất mọi phiên và dừng bán tất cả cửa hàng của tài khoản này. Mở lại cửa hàng không gỡ khóa tài khoản.` : dialog === 'suspend' ? `${detail.store.name}: chỉ tạm dừng bán, chủ cửa hàng vẫn quản lý và xử lý đơn cũ.` : `${detail.store.name}: thao tác được ghi vào lịch sử quản trị.`} busy={saving} error={actionError} needsReason={dialog !== 'approve'} onConfirm={confirm} onClose={close} /> : dialog && <StoreDialog visible title="Chi tiết cửa hàng" onClose={close}><Text style={ui.muted}>{state.detailError || 'Đang tải dữ liệu cửa hàng…'}</Text></StoreDialog>}
    {file && <StoreDocumentView file={file} onClose={() => setFile(null)} />}
  </>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8F7FA' }, content: { padding: 20, gap: 16, maxWidth: 1900, alignSelf: 'center', width: '100%', paddingBottom: 32 }, mobile: { padding: 12 }, headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }, intro: { flexDirection: 'row', alignItems: 'center', gap: 11, flexShrink: 1 }, accent: { width: 4, height: 36, borderRadius: 3, backgroundColor: '#F22A3B' }, heading: { fontSize: 21, color: '#25202C', fontWeight: '700', letterSpacing: -.5 }, subtitle: { color: '#93879E', fontSize: 11, lineHeight: 18, marginTop: 3 },
  summary: { maxWidth: 1050, width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }, summaryCard: { minHeight: 92, padding: 14, flexDirection: 'row', alignItems: 'flex-start', gap: 11 }, summaryIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, summaryTitle: { color: '#8A7D96', fontSize: 11, lineHeight: 16 }, summaryValue: { color: '#29202F', fontSize: 22, lineHeight: 28, fontWeight: '800' }, growth: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 3 }, growthText: { fontSize: 10, fontWeight: '600', color: '#22A65A' }, growthNote: { fontSize: 9, color: '#A092AA' },
  listPanel: { padding: 12, minHeight: 570 }, tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, borderBottomWidth: 1, borderBottomColor: '#F1EDF5', marginHorizontal: -2, marginBottom: 12 }, tab: { paddingHorizontal: 8, minHeight: 39, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' }, tabSelected: { borderBottomColor: '#F02B3E' }, tabText: { color: '#81738D', fontSize: 12 }, tabTextSelected: { color: '#E7263A', fontWeight: '600' }, filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 15 }, search: { flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderColor: '#EDE7F2', borderRadius: 7, paddingHorizontal: 9, minHeight: 34, flexGrow: 1, flexBasis: 210 }, searchInput: { flex: 1, minWidth: 0, color: '#564761', fontSize: 11, paddingVertical: 8, outlineWidth: 0 }, notice: { backgroundColor: '#EAF8EF', color: '#24894A', borderRadius: 8, padding: 10, fontSize: 12 }, detailLoading: { padding: 16, gap: 10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
