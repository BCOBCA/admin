import { Pressable, StyleSheet, Text, View } from 'react-native';
import { feedbackCode, parseSupportContent, supportStatus, type SupportPage, type SupportRequest } from '../../features/support';
import { orderTime } from '../../features/storeOrders';
import { colors } from '../../theme';
import { StoreSectionPagination } from '../stores/StoreSectionPagination';
import { ui } from '../stores/StoreControls';

export function SupportBadge({ status }: { status: SupportRequest['status'] }) {
  return <View style={[s.badge, status === 'RESOLVED' && s.resolved]}><Text style={[s.badgeText, status === 'RESOLVED' && { color: '#278947' }]}>{supportStatus(status)}</Text></View>;
}
export function SupportTable({ data, selected, compact, onSelect, onPage }: { data: SupportPage; selected?: string; compact: boolean; onSelect: (id: string) => void; onPage: (page: number) => void }) {
  return <View>
    {!compact && <View style={s.header}>{['Mã yêu cầu', 'Chủ đề', 'Nội dung tóm tắt', 'Ngày gửi', 'Trạng thái'].map((label, i) => <Text key={label} style={[s.cell, s.label, i === 1 && s.subject, i === 2 && s.message]}>{label}</Text>)}</View>}
    {data.items.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Xem yêu cầu ${feedbackCode(item.id)}`} accessibilityState={{ selected: selected === item.id }} onPress={() => onSelect(item.id)} style={({ pressed }) => [s.row, compact && s.compactRow, selected === item.id && s.selected, pressed && { backgroundColor: '#FFF0EE' }]}>
      {compact ? <><View style={s.compactHeading}><Text style={s.code}>{feedbackCode(item.id)}</Text><SupportBadge status={item.status} /></View><Text style={s.subjectText}>{item.subject}</Text><Text numberOfLines={2} style={s.text}>{parseSupportContent(item.content).message}</Text><Text style={ui.muted}>{orderTime(item.createdAt)}</Text></> : <>
        <Text numberOfLines={1} style={[s.cell, s.code]}>{feedbackCode(item.id)}</Text>
        <Text numberOfLines={2} style={[s.cell, s.subject, s.subjectText]}>{item.subject}</Text>
        <Text numberOfLines={2} style={[s.cell, s.message, s.text]}>{parseSupportContent(item.content).message}</Text>
        <Text style={[s.cell, s.text]}>{orderTime(item.createdAt)}</Text>
        <View style={s.cell}><SupportBadge status={item.status} /></View>
      </>}
    </Pressable>)}
    {data.items.length === 0 && <View style={ui.empty}><Text style={s.emptyTitle}>Không tìm thấy yêu cầu</Text><Text style={ui.muted}>Thử thay đổi từ khóa hoặc bộ lọc.</Text></View>}
    <View style={s.pagination}><StoreSectionPagination page={data} onPage={onPage} /></View>
  </View>;
}
const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 42, backgroundColor: '#F8F7FA', borderBottomWidth: 1, borderBottomColor: colors.border },
  cell: { flex: 1, minWidth: 0, paddingHorizontal: 8 }, subject: { flex: 1.45 }, message: { flex: 2.2 }, label: { fontSize: 10, lineHeight: 16, fontWeight: '600', color: '#6F6578' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#F0ECF2' }, selected: { backgroundColor: '#FFF0F0' }, text: { fontSize: 11, lineHeight: 17, color: '#5E5367' }, subjectText: { fontSize: 11, lineHeight: 18, fontWeight: '500', color: '#3C3245' }, code: { fontSize: 10, lineHeight: 17, fontWeight: '700', color: colors.primary },
  badge: { alignSelf: 'flex-start', backgroundColor: '#FFE8E6', borderRadius: 5, paddingHorizontal: 7, paddingVertical: 4 }, resolved: { backgroundColor: '#E7F7EC' }, badgeText: { fontSize: 9, lineHeight: 14, fontWeight: '600', color: '#C83835' }, compactRow: { flexDirection: 'column', alignItems: 'stretch', padding: 14, gap: 7 }, compactHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, pagination: { padding: 14, paddingTop: 0 }, emptyTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
});
