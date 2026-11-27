import { ChevronRight } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { formatDate } from '../../features/dashboard';
import { userRoleLabel, type UserPage, type UserRow } from '../../features/users';
import { StoreSectionPagination } from '../stores/StoreSectionPagination';
import { ui } from '../stores/StoreControls';
import { UserAvatar, UserBadge } from './UserControls';

const columns = [1.9, 1.7, 1, 1, 1.2, 1.2];
export function UsersTable({ page, onOpen, onPage }: { page: UserPage<UserRow>; onOpen: (id: string) => void; onPage: (value: number) => void }) {
  const { width } = useWindowDimensions();
  return <>{width < 900 && <Text style={styles.hint}>Cuộn ngang để xem đầy đủ thông tin.</Text>}
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}><View style={styles.table}>
      <View style={styles.header}>{['Người dùng', 'Liên hệ', 'Vai trò', 'Ngày đăng ký', 'Trạng thái', 'Xác minh'].map((label, i) => <Text key={label} style={[styles.label, { flex: columns[i] }]}>{label}</Text>)}<View style={styles.arrow} /></View>
      {page.items.length === 0 ? <View style={ui.empty}><Text style={ui.bodyText}>Không tìm thấy người dùng</Text><Text style={ui.muted}>Thử đổi từ khóa hoặc bộ lọc.</Text></View> : page.items.map(user => <Pressable key={user.id} accessibilityRole="link" accessibilityLabel={`Xem người dùng ${user.fullName}`} onPress={() => onOpen(user.id)} style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [styles.row, (hovered || pressed) && styles.hovered]}>
        <View style={[styles.identity, { flex: columns[0] }]}><UserAvatar key={`${user.id}/${user.avatarUrl}`} name={user.fullName} uri={user.avatarUrl} size={32} /><View style={styles.copy}><Text numberOfLines={1} style={styles.name}>{user.fullName}</Text><Text numberOfLines={1} style={styles.secondary}>{user.nickname ? `@${user.nickname}` : 'Chưa có biệt danh'}</Text></View></View>
        <View style={{ flex: columns[1], minWidth: 0, gap: 2 }}><Text numberOfLines={1} style={styles.body}>{user.email || '—'}</Text><Text numberOfLines={1} style={styles.secondary}>{user.phone || '—'}</Text></View>
        <Text style={[styles.body, { flex: columns[2] }]}>{userRoleLabel(user.role)}</Text><Text style={[styles.body, { flex: columns[3] }]}>{formatDate(user.createdAt)}</Text>
        <View style={{ flex: columns[4] }}><UserBadge active={user.active} /></View><View style={{ flex: columns[5] }}><UserBadge verified={user.emailVerified || user.phoneVerified} /></View><View style={styles.arrow}><ChevronRight size={15} color="#A69AAE" /></View>
      </Pressable>)}
    </View></ScrollView><StoreSectionPagination page={page} onPage={onPage} />
  </>;
}
const styles = StyleSheet.create({
  table: { minWidth: 880, flex: 1 }, header: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 7, backgroundColor: '#F6F4F8', paddingHorizontal: 12, minHeight: 36 }, label: { fontSize: 11, color: '#84758F', fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, minHeight: 56, borderBottomWidth: 1, borderBottomColor: '#F0ECF3' }, hovered: { backgroundColor: '#FFF8FA' }, identity: { flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 }, copy: { flex: 1, minWidth: 0, gap: 2 }, name: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: '#3A2E45' }, body: { fontSize: 11, lineHeight: 17, color: '#514459' }, secondary: { fontSize: 10, lineHeight: 16, color: '#9B8FA7' }, arrow: { width: 18, alignItems: 'center' }, hint: { fontSize: 10, color: '#95899F', marginBottom: 10 },
});
