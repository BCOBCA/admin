import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, LockKeyhole, RefreshCw, UnlockKeyhole } from 'lucide-react-native';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { api } from '../services/api';
import { ApiError } from '../services/client';
import { useUserDetail } from '../features/useUserDetail';
import { userRoleLabel, type UserRow, type UserSection } from '../features/users';
import { UserAvatar, UserBadge } from '../components/users/UserControls';
import { UserOverview } from '../components/users/UserOverview';
import { UserSections } from '../components/users/UserSections';
import { StoreConfirm } from '../components/stores/StoreForms';
import { ui } from '../components/stores/StoreControls';

type Tab = 'overview' | UserSection;
const tabs: { key: Tab; label: string }[] = [{ key: 'overview', label: 'Tổng quan' }, { key: 'orders', label: 'Đơn hàng' }, { key: 'stores', label: 'Cửa hàng' }, { key: 'reviews', label: 'Đánh giá' }, { key: 'history', label: 'Lịch sử xử lý' }];
function UserDetails({ id, initialTab }: { id: string; initialTab: Tab }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const state = useUserDetail(id);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [confirmation, setConfirmation] = useState<UserRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);
  const user = state.data?.user ?? state.user;
  const back = () => { if (!saving) { if (router.canGoBack()) router.back(); else router.replace('/users'); } };
  const confirm = async (reason: string) => {
    if (!confirmation || saving) return;
    setSaving(true); setActionError('');
    try {
      await api.request(`/admin/users/${encodeURIComponent(confirmation.id)}/status`, 'PUT', { active: !confirmation.active, reason, updatedAt: confirmation.updatedAt });
      setConfirmation(null); setFeedback({ error: false, text: confirmation.active ? 'Đã khóa tài khoản và thu hồi các phiên đăng nhập.' : 'Đã mở khóa tài khoản. Người dùng cần đăng nhập lại.' });
      state.page('history', 1); state.refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể thay đổi trạng thái tài khoản.';
      if (error instanceof ApiError && error.status === 409) { setConfirmation(null); setFeedback({ error: true, text: message }); state.refresh(); }
      else setActionError(message);
    } finally { setSaving(false); }
  };
  return <>
    <ScrollView style={styles.page} contentContainerStyle={[styles.content, width < 600 && styles.mobile]} keyboardShouldPersistTaps="handled">
      <View style={styles.heading}><Pressable accessibilityRole="button" accessibilityLabel="Quay lại danh sách người dùng" disabled={saving} onPress={back} style={styles.back}><ArrowLeft size={18} color="#D92B40" /><Text style={styles.backText}>Danh sách người dùng</Text></Pressable><Text style={styles.caption}>Quản lý tài khoản</Text></View>
      <View style={[ui.panel, styles.hero]}>{user ? <><UserAvatar key={`${user.id}/${user.avatarUrl}`} name={user.fullName} uri={user.avatarUrl} size={64} /><View style={styles.identity}><Text role="heading" aria-level={1} style={styles.name}>{user.fullName}</Text><Text style={ui.muted}>{user.nickname ? `@${user.nickname}` : user.email || user.phone}</Text><View style={styles.badges}><UserBadge active={user.active} /><Text style={styles.role}>{userRoleLabel(user.role)}</Text></View></View><Pressable accessibilityRole="button" disabled={saving || state.loading || !!state.error} onPress={() => { setConfirmation(user); setActionError(''); setFeedback(null); }} style={[user.active ? ui.primary : styles.unlock, styles.statusButton, (saving || state.loading) && { opacity: .5 }]}>{user.active ? <LockKeyhole size={16} color="#FFF" /> : <UnlockKeyhole size={16} color="#24894A" />}<Text style={user.active ? ui.primaryText : styles.unlockText}>{user.active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}</Text></Pressable></> : <Text role="heading" aria-level={1} style={styles.name}>Chi tiết người dùng</Text>}</View>
      {feedback && <Text accessibilityLiveRegion="polite" style={[styles.notice, feedback.error && styles.noticeError]}>{feedback.text}</Text>}
      <View style={styles.tabsPanel}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>{tabs.map(item => <Pressable key={item.key} accessibilityRole="tab" aria-selected={tab === item.key} onPress={() => setTab(item.key)} style={[styles.tab, tab === item.key && styles.selectedTab]}><Text style={[styles.tabText, tab === item.key && styles.selectedText]}>{item.label}</Text></Pressable>)}</ScrollView></View>
      {state.loading ? <View style={[ui.panel, styles.state]}><ActivityIndicator color="#D92B40" /><Text style={ui.muted}>Đang tải chi tiết người dùng…</Text></View> : state.error ? <View style={[ui.panel, styles.state]}><Text style={styles.errorTitle}>{state.status === 404 ? 'Không tìm thấy người dùng' : 'Chưa tải được chi tiết'}</Text><Text role="alert" style={ui.error}>{state.error}</Text><Pressable accessibilityRole="button" onPress={state.refresh} style={ui.secondary}><RefreshCw size={15} color="#D92B40" /><Text style={ui.bodyText}>Thử lại</Text></Pressable></View> : state.data && (tab === 'overview' ? <UserOverview detail={state.data} onTab={setTab} /> : <UserSections detail={state.data} tab={tab} onPage={value => state.page(tab, value)} />)}
    </ScrollView>
    {confirmation && <StoreConfirm title={confirmation.active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'} description={confirmation.active ? `Khóa tài khoản ${confirmation.fullName}, thu hồi mọi phiên đăng nhập và dừng bán các cửa hàng sở hữu. Người dùng không thể đăng nhập cho đến khi được mở khóa.` : `Mở khóa tài khoản ${confirmation.fullName}. Người dùng cần đăng nhập lại. Các cửa hàng đã dừng bán sẽ không tự mở lại.`} busy={saving} error={actionError} onConfirm={reason => void confirm(reason)} onClose={() => { if (!saving) setConfirmation(null); }} />}
  </>;
}
export default function UserDetailScreen() {
  const params = useLocalSearchParams<{ id?: string; tab?: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  return <UserDetails key={id} id={id} initialTab={params.tab === 'orders' ? 'orders' : 'overview'} />;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8F7FA' }, content: { padding: 20, paddingBottom: 32, width: '100%', maxWidth: 1600, alignSelf: 'center', gap: 16 }, mobile: { padding: 12 }, heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }, back: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 }, backText: { fontSize: 11, color: '#D92B40', fontWeight: '500' }, caption: { fontSize: 11, color: '#9B8FA7' },
  hero: { padding: 20, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 }, identity: { flex: 1, minWidth: 150, gap: 5 }, name: { fontSize: 22, lineHeight: 31, fontWeight: '700', color: '#352B3F' }, badges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }, role: { fontSize: 11, color: '#978A9F' }, statusButton: { alignSelf: 'center' }, unlock: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 38, paddingHorizontal: 14, borderRadius: 7, backgroundColor: '#EAF8EF', borderWidth: 1, borderColor: '#D9EDDF' }, unlockText: { fontSize: 12, fontWeight: '600', color: '#24894A' },
  tabsPanel: { backgroundColor: '#FFF', borderRadius: 9, borderWidth: 1, borderColor: '#EDE9F0', paddingHorizontal: 10 }, tabs: { gap: 10 }, tab: { minHeight: 48, paddingHorizontal: 14, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' }, selectedTab: { borderBottomColor: '#ED2D42' }, tabText: { fontSize: 12, color: '#93839D' }, selectedText: { color: '#DD2B40', fontWeight: '600' }, state: { padding: 28, gap: 14, alignItems: 'center' }, errorTitle: { fontSize: 15, fontWeight: '600', color: '#45394F' }, notice: { backgroundColor: '#EAF8EF', color: '#24894A', padding: 12, borderRadius: 8, fontSize: 12, lineHeight: 19 }, noticeError: { backgroundColor: '#FFF0F2', color: '#D92B40' },
});
