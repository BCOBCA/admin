import { ChevronLeft, ChevronRight, Square, SquareCheck } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatDate, number } from '../../features/dashboard';
import type { StorePage } from '../../features/stores';
import { StoreBadge, StoreLogo, ui } from './StoreControls';

export function StoresTable({ page, selected, onSelect, onPage }: { page: StorePage; selected: string | null; onSelect: (id: string | null) => void; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(page.totalItems / page.pageSize));
  const buttons = [...new Set([1, Math.max(1, page.page - 1), page.page, Math.min(pages, page.page + 1), pages])].sort((a,b) => a-b);
  return <><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}><View style={styles.table}>
    <View style={styles.header}><View style={styles.check}><Square size={13} color="#8C8796" /></View>{['Cửa hàng','Chủ cửa hàng','Liên hệ','Ngày tham gia','Trạng thái','Xác minh'].map((label,i) => <Text key={label} style={[styles.headerText, { flex: [1.8,1.2,1.5,1.05,1.2,1.25][i] }]}>{label}</Text>)}</View>
    {page.items.length === 0 ? <View style={ui.empty}><Text style={ui.bodyText}>Không tìm thấy cửa hàng</Text><Text style={ui.muted}>Thử đổi từ khóa hoặc bộ lọc.</Text></View> : page.items.map(s => <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`Xem cửa hàng ${s.name}`} aria-expanded={selected === s.id} onPress={() => onSelect(s.id)} style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [styles.row, hovered && styles.hovered, selected === s.id && styles.selected, pressed && { opacity: .8 }]}>
      <View pointerEvents="none" style={styles.check}>{selected === s.id ? <SquareCheck size={14} color="#E52B3D" /> : <Square size={14} color="#96909E" />}</View>
      <View style={styles.storeCell}><StoreLogo key={s.id} store={s} size={29} /><View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={styles.name}>{s.name}</Text><Text numberOfLines={1} style={styles.handle}>@{s.slug}</Text></View></View>
      <Text numberOfLines={2} style={[styles.cell, { flex: 1.2 }]}>{s.ownerName}</Text>
      <View style={{ flex: 1.5, minWidth: 0 }}><Text numberOfLines={1} style={styles.cell}>{s.phone || '—'}</Text><Text numberOfLines={1} style={styles.handle}>{s.email || '—'}</Text></View>
      <Text style={[styles.cell, { flex: 1.05 }]}>{formatDate(s.createdAt)}</Text>
      <View style={{ flex: 1.2 }}><StoreBadge status={s.status} /></View><View style={{ flex: 1.25 }}><StoreBadge verified={s.isVerified} /></View>
    </Pressable>)}
  </View></ScrollView>
    <View style={styles.footer}><Text style={ui.muted}>Hiển thị {page.items.length ? (page.page - 1) * page.pageSize + 1 : 0} – {Math.min(page.page * page.pageSize, page.totalItems)} trên {number(page.totalItems)} cửa hàng</Text><View style={styles.pagination}>
      <Pressable accessibilityRole="button" accessibilityLabel="Trang trước" disabled={page.page <= 1} onPress={() => onPage(page.page-1)} style={styles.page}><ChevronLeft size={14} color={page.page <= 1 ? '#CCC6D1' : '#655E70'} /></Pressable>
      {buttons.map((n,i) => <View key={n} style={{ flexDirection: 'row', alignItems: 'center' }}>{i > 0 && n - buttons[i-1] > 1 && <Text style={ui.muted}> … </Text>}<Pressable accessibilityRole="button" accessibilityLabel={`Trang ${n}`} accessibilityState={{ selected: n === page.page }} onPress={() => onPage(n)} style={[styles.page, n === page.page && styles.currentPage]}><Text style={[styles.pageText, n === page.page && { color: '#FFF' }]}>{n}</Text></Pressable></View>)}
      <Pressable accessibilityRole="button" accessibilityLabel="Trang sau" disabled={page.page >= pages} onPress={() => onPage(page.page+1)} style={styles.page}><ChevronRight size={14} color={page.page >= pages ? '#CCC6D1' : '#655E70'} /></Pressable>
    </View></View>
  </>;
}
const styles = StyleSheet.create({
  table: { minWidth: 680, flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 37, paddingHorizontal: 7, gap: 8, backgroundColor: '#F5F3F7', borderRadius: 7 },
  headerText: { fontSize: 10, fontWeight: '600', color: '#6F687C' },
  check: { width: 20, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 53, paddingHorizontal: 7, borderBottomWidth: 1, borderBottomColor: '#F1EEF4' },
  hovered: { backgroundColor: '#FFF5F7' },
  selected: { backgroundColor: '#FFFAFB' },
  storeCell: { flex: 1.8, flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 0, minHeight: 44 },
  name: { color: '#2B2731', fontSize: 11, lineHeight: 17, fontWeight: '600' },
  handle: { color: '#8C8497', fontSize: 9, lineHeight: 15 },
  cell: { fontSize: 10, lineHeight: 16, color: '#494251' },
  footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 18 },
  pagination: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  page: { minWidth: 29, minHeight: 30, borderWidth: 1, borderColor: '#EBE6F0', borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  currentPage: { backgroundColor: '#E82435', borderColor: '#E82435' },
  pageText: { color: '#645C70', fontSize: 11 },
});
