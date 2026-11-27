import { Box, ChevronRight, Flag, Headset, RotateCcw, Store, Wallet } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { number, type DashboardTask } from '../../features/dashboard';
import { DashboardPanel } from './DashboardPanel';

const definitions = [
  { key: 'stores', label: 'Hồ sơ cửa hàng chờ duyệt', Icon: Store },
  { key: 'products', label: 'Sản phẩm chờ kiểm duyệt', Icon: Box },
  { key: 'withdrawals', label: 'Yêu cầu rút tiền', Icon: Wallet },
  { key: 'refunds', label: 'Yêu cầu hoàn tiền', Icon: RotateCcw },
  { key: 'reports', label: 'Báo cáo vi phạm', Icon: Flag },
  { key: 'support', label: 'Hỗ trợ chưa trả lời', Icon: Headset },
];
export function DashboardTasks({ tasks, onSelect, style }: { tasks: DashboardTask[]; onSelect: (key: string) => void; style?: StyleProp<ViewStyle> }) {
  return <DashboardPanel title="Việc cần xử lý" style={style}><View style={styles.list}>{definitions.map(({ key, label, Icon }) => {
    const count = tasks.find(task => task.key === key)?.count;
    const available = count != null;
    return <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${label}: ${available ? number(count) : 'Chưa có dữ liệu'}`} disabled={!available} accessibilityState={{ disabled: !available }} onPress={() => onSelect(key)} style={({ pressed }) => [styles.row, pressed && { opacity: .6 }]}>
      <View style={styles.icon}><Icon size={17} color="#F02537" strokeWidth={1.8} /></View><Text style={styles.label}>{label}</Text><Text style={[styles.count, !available && styles.unavailable]}>{available ? number(count) : '—'}</Text><ChevronRight size={12} color={available ? '#E72B3C' : '#C8C3CD'} />
    </Pressable>;
  })}</View></DashboardPanel>;
}
const styles = StyleSheet.create({
  list: { flex: 1, justifyContent: 'space-evenly' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 34, borderBottomWidth: 1, borderBottomColor: '#F5F2F5' },
  icon: { width: 28, height: 28, borderRadius: 9, backgroundColor: '#FFF0F2', alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, minWidth: 0, fontSize: 11, lineHeight: 16, color: '#35333B' },
  count: { minWidth: 30, textAlign: 'center', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 12, color: '#F02537', backgroundColor: '#FFF0F2', fontSize: 11, fontWeight: '600' },
  unavailable: { color: '#AAA3B0', backgroundColor: '#F6F4F7' },
});
