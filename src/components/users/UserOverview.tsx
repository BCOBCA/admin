import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BadgeCheck, CheckCircle2, Clock3, ShieldCheck, ShoppingBag, Wallet, Store, Star } from 'lucide-react-native';
import { formatDate, money, number } from '../../features/dashboard';
import { orderTime } from '../../features/storeOrders';
import { userRoleLabel, type UserDetail, type UserSection } from '../../features/users';
import { ResourceField, ResourcePanel, resourceStyles as r } from '../stores/StoreResourceLayout';
import { ui } from '../stores/StoreControls';

export function UserOverview({ detail, onTab }: { detail: UserDetail; onTab: (tab: UserSection) => void }) {
  const { user, stats } = detail;
  const wide = useWindowDimensions().width >= 1200;
  return <View style={wide ? r.row : r.column}>
    <ResourcePanel title="Thông tin người dùng" style={wide && r.flex}>
      <View style={styles.grid}><View style={styles.field}><ResourceField label="Họ và tên" value={user.fullName} /></View><View style={styles.field}><ResourceField label="Biệt danh" value={user.nickname} /></View>
        <View style={styles.field}><ResourceField label="Email" value={user.email} /><Text style={[styles.verified, user.emailVerified && styles.verifiedYes]}>{user.emailVerified ? 'Đã xác minh email' : 'Chưa xác minh email'}</Text></View>
        <View style={styles.field}><ResourceField label="Số điện thoại" value={user.phone} /><Text style={[styles.verified, user.phoneVerified && styles.verifiedYes]}>{user.phoneVerified ? 'Đã xác minh số điện thoại' : 'Chưa xác minh số điện thoại'}</Text></View>
        <View style={styles.field}><ResourceField label="Ngày sinh" value={detail.dateOfBirth ? formatDate(detail.dateOfBirth) : '—'} /></View><View style={styles.field}><ResourceField label="Vai trò" value={userRoleLabel(user.role)} /></View>
        <View style={styles.field}><ResourceField label="Ngày đăng ký" value={orderTime(user.createdAt)} /></View><View style={styles.field}><ResourceField label="Đăng nhập gần nhất" value={user.lastLoginAt ? orderTime(user.lastLoginAt) : '—'} /></View>
      </View>
      <View style={r.divider}><ResourceField label="Mã tài khoản" value={user.id} />{detail.referralCode && <ResourceField label="Mã giới thiệu" value={detail.referralCode} />}</View>
    </ResourcePanel>
    <View style={[r.column, wide && r.flex]}>
      <ResourcePanel title="Hoạt động tài khoản"><View style={styles.metrics}>{[
        { label: 'Đơn đã mua', value: number(stats.orders), tab: 'orders' as const, Icon: ShoppingBag, color: '#D92B40', background: '#FFF0F2' },
        { label: 'Giá trị đơn hoàn thành', value: money(stats.completedValue), tab: 'orders' as const, Icon: Wallet, color: '#24894A', background: '#EAF8EF' },
        { label: 'Cửa hàng sở hữu', value: number(stats.stores), tab: 'stores' as const, Icon: Store, color: '#3971CA', background: '#EDF4FF' },
        { label: 'Đánh giá đã viết', value: number(stats.reviews), tab: 'reviews' as const, Icon: Star, color: '#B77F22', background: '#FFF7E7' },
      ].map(metric => <Pressable key={metric.label} accessibilityRole="button" accessibilityLabel={`Xem ${metric.label}`} onPress={() => onTab(metric.tab)} style={styles.metric}><View style={styles.metricHeading}><Text style={[ui.muted, styles.metricLabel]}>{metric.label}</Text><View aria-hidden style={[styles.metricIcon, { backgroundColor: metric.background }]}><metric.Icon size={17} color={metric.color} /></View></View><Text style={[styles.metricValue, { color: metric.color }]}>{metric.value}</Text></Pressable>)}</View><Text style={styles.note}>Giá trị đơn đã hoàn thành, không gồm đơn hoàn tiền.</Text></ResourcePanel>
      <ResourcePanel title="Trạng thái và xác minh"><View style={styles.state}><CheckCircle2 size={18} color={user.active ? '#29A45B' : '#D92B40'} /><ResourceField label="Trạng thái tài khoản" value={user.active ? 'Đang hoạt động' : 'Bị khóa'} /></View><View style={styles.state}><BadgeCheck size={18} color="#96889F" /><ResourceField label="Xác minh liên hệ" value={user.emailVerified || user.phoneVerified ? 'Đã xác minh ít nhất một phương thức liên hệ' : 'Chưa xác minh email hoặc số điện thoại'} /></View><View style={styles.state}><ShieldCheck size={18} color="#96889F" /><Text style={r.body}>Hồ sơ và vai trò chỉ được xem tại trang quản trị.</Text></View><Pressable accessibilityRole="button" onPress={() => onTab('history')} style={styles.history}><Clock3 size={15} color="#D92B40" /><Text style={styles.historyText}>Xem lịch sử xử lý</Text></Pressable></ResourcePanel>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  metricHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, metricLabel: { flex: 1, minWidth: 0 }, metricIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 }, field: { width: '46%', minWidth: 0, gap: 5 }, verified: { fontSize: 10, lineHeight: 16, color: '#A398AD' }, verifiedYes: { color: '#299753' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, metric: { width: '47%', flexGrow: 1, minWidth: 0, padding: 12, gap: 8, borderWidth: 1, borderColor: '#F0ECF3', borderRadius: 8, backgroundColor: '#FCFBFD' }, metricValue: { fontSize: 19, lineHeight: 27, fontWeight: '700', color: '#3A2E45' }, note: { fontSize: 10, lineHeight: 16, color: '#A194A9' },
  state: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 }, history: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingTop: 4, minHeight: 36 }, historyText: { fontSize: 11, color: '#D92B40', fontWeight: '600' },
});
