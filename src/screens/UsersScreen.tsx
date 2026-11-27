import { useCallback, useRef } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { BadgeCheck, CheckCircle2, Filter, LockKeyhole, Search, Users } from 'lucide-react-native';
import { number } from '../features/dashboard';
import { useUserManagement } from '../features/useUserManagement';
import { userStatusLabels } from '../features/users';
import { StoreSelect, ui } from '../components/stores/StoreControls';
import { UsersTable } from '../components/users/UsersTable';

const counters = [
  { key: 'total', label: 'Tổng người dùng', note: 'Tài khoản trên hệ thống', Icon: Users, color: '#ED3349', background: '#FFF0F2' },
  { key: 'active', label: 'Đang hoạt động', note: 'Có thể đăng nhập', Icon: CheckCircle2, color: '#29A45B', background: '#EAF8EF' },
  { key: 'locked', label: 'Bị khóa', note: 'Đã ngừng truy cập', Icon: LockKeyhole, color: '#E08A2F', background: '#FFF5E9' },
  { key: 'verified', label: 'Đã xác minh', note: 'Email hoặc số điện thoại', Icon: BadgeCheck, color: '#5A83C6', background: '#EDF4FF' },
] as const;
export default function UsersScreen() {
  const state = useUserManagement();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const hasFocused = useRef(false);
  const refresh = state.refresh;
  useFocusEffect(useCallback(() => { if (hasFocused.current) refresh(); hasFocused.current = true; }, [refresh]));
  return <ScrollView style={styles.page} contentContainerStyle={[styles.content, width < 600 && styles.mobile]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
    <View style={styles.headingRow}><View style={styles.intro}><View style={styles.accent} /><View style={styles.grow}><Text role="heading" aria-level={1} style={styles.heading}>Quản lý người dùng</Text><Text style={styles.subtitle}>Theo dõi tài khoản, hoạt động mua hàng và lịch sử xử lý trên hệ thống.</Text></View></View></View>
    <View style={styles.counters}>{counters.map(counter => <Pressable key={counter.key} accessibilityRole="button" accessibilityLabel={`Lọc ${counter.label}`} onPress={() => state.filter(counter.key === 'verified' ? { verification: 'verified', status: 'all' } : { status: counter.key === 'total' ? 'all' : counter.key, verification: 'all' })} style={[ui.panel, styles.counter, { width: width < 600 ? '48%' : '24%' }]}><View style={[styles.counterIcon, { backgroundColor: counter.background }]}><counter.Icon size={18} color={counter.color} /></View><View style={styles.grow}><Text style={styles.counterLabel}>{counter.label}</Text><Text style={styles.counterValue}>{state.summary ? number(state.summary[counter.key]) : '—'}</Text><Text style={styles.counterNote}>{counter.note}</Text></View></Pressable>)}</View>
    {!!state.summaryError && <View style={styles.error}><Text role="alert" style={ui.error}>{state.summaryError}</Text><Pressable accessibilityRole="button" onPress={state.refresh} style={ui.secondary}><Text style={ui.bodyText}>Thử lại thống kê</Text></Pressable></View>}
    <View style={[ui.panel, styles.list]}>
      <View style={styles.tabs}>{['all', 'active', 'locked'].map(key => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: state.filters.status === key }} onPress={() => state.filter({ status: key })} style={[styles.tab, state.filters.status === key && styles.selectedTab]}><Text style={[styles.tabText, state.filters.status === key && styles.selectedTabText]}>{userStatusLabels[key]}</Text></Pressable>)}</View>
      <View style={styles.filters}>
        <View style={styles.search}><Search size={16} color="#A99CB1" /><TextInput accessibilityLabel="Tìm kiếm người dùng" placeholder="Tìm theo tên, email, số điện thoại…" placeholderTextColor="#ADA0B5" value={state.filters.search} onChangeText={search => state.filter({ search })} maxLength={200} style={styles.searchInput} /></View>
        <StoreSelect label="Trạng thái" value={state.filters.status} options={Object.entries(userStatusLabels).map(([key, label]) => ({ key, label }))} onChange={status => state.filter({ status })} />
        <StoreSelect label="Xác minh" value={state.filters.verification} options={[{ key: 'all', label: 'Tất cả' }, { key: 'verified', label: 'Đã xác minh' }, { key: 'unverified', label: 'Chưa xác minh' }]} onChange={verification => state.filter({ verification })} />
        <StoreSelect label="Ngày đăng ký" value={state.filters.joined} options={[{ key: 'all', label: 'Tất cả' }, { key: 'week', label: '7 ngày qua' }, { key: 'month', label: '30 ngày qua' }]} onChange={joined => state.filter({ joined })} />
        <StoreSelect label="Sắp xếp" value={state.filters.sort} options={[{ key: 'newest', label: 'Mới nhất' }, { key: 'oldest', label: 'Cũ nhất' }, { key: 'name', label: 'Tên A–Z' }]} onChange={sort => state.filter({ sort })} />
        <Pressable accessibilityRole="button" accessibilityLabel="Xóa bộ lọc người dùng" onPress={state.reset} style={ui.select}><Filter size={14} color="#8A7D96" /><Text style={ui.selectText}>Xóa lọc</Text></Pressable>
      </View>
      {state.loading ? <View style={ui.empty}><ActivityIndicator color="#D92B40" /><Text style={ui.muted}>Đang tải người dùng…</Text></View> : state.error ? <View style={ui.empty}><Text role="alert" style={ui.error}>{state.error}</Text><Pressable accessibilityRole="button" onPress={state.refresh} style={ui.secondary}><Text style={ui.bodyText}>Thử lại</Text></Pressable></View> : state.page && <UsersTable page={state.page} onPage={page => state.filter({ page })} onOpen={id => router.push({ pathname: '/users/[id]', params: { id } })} />}
    </View>
  </ScrollView>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8F7FA' }, content: { padding: 16, paddingBottom: 24, gap: 12, maxWidth: 1800, width: '100%', alignSelf: 'center' }, mobile: { padding: 12 }, headingRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }, intro: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 220 }, accent: { width: 3, height: 32, borderRadius: 3, backgroundColor: '#F02B3E' }, grow: { flex: 1, minWidth: 0 }, heading: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: '#352B3F' }, subtitle: { fontSize: 11, lineHeight: 18, color: '#97889F', marginTop: 2 },
  counters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 }, counter: { padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 78 }, counterIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 10 }, counterLabel: { fontSize: 11, lineHeight: 18, color: '#8B7D95' }, counterValue: { fontSize: 22, lineHeight: 26, fontWeight: '700', color: '#352B3F', marginVertical: 1 }, counterNote: { fontSize: 9, lineHeight: 15, color: '#A194A9' },
  list: { padding: 12 }, tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, borderBottomWidth: 1, borderBottomColor: '#F0ECF3', marginBottom: 10 }, tab: { paddingHorizontal: 8, minHeight: 36, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' }, selectedTab: { borderBottomColor: '#ED2D42' }, tabText: { fontSize: 12, color: '#93839D' }, selectedTabText: { color: '#DD2B40', fontWeight: '600' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }, search: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36, borderWidth: 1, borderColor: '#EDE9F0', borderRadius: 7, paddingHorizontal: 10, flexGrow: 1, flexBasis: 250 }, searchInput: { fontSize: 11, color: '#514459', flex: 1, minWidth: 0, paddingVertical: 8, outlineWidth: 0 }, error: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
});
