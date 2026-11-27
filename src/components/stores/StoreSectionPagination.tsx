import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StoreSectionPage } from '../../features/stores';
import { ui } from './StoreControls';

export function StoreSectionPagination({ page, onPage }: { page: StoreSectionPage; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(page.totalItems / page.pageSize));
  const buttons = [...new Set([1, Math.max(1, page.page - 1), page.page, Math.min(pages, page.page + 1), pages])].sort((a, b) => a - b);
  return <View style={styles.footer}>
    <Text accessibilityLiveRegion="polite" style={ui.muted}>Hiển thị {page.totalItems ? (page.page - 1) * page.pageSize + 1 : 0} – {Math.min(page.page * page.pageSize, page.totalItems)} trên {page.totalItems} mục</Text>
    <View style={styles.buttons}>
      <Pressable accessibilityRole="button" accessibilityLabel="Trang trước" disabled={page.page <= 1} onPress={() => onPage(page.page - 1)} style={[styles.button, page.page <= 1 && styles.disabled]}><ChevronLeft size={16} color="#655E70" /></Pressable>
      {buttons.map((n, i) => <View key={n} style={styles.buttons}>{i > 0 && n - buttons[i - 1] > 1 && <Text style={ui.muted}>…</Text>}<Pressable accessibilityRole="button" accessibilityLabel={`Trang ${n}`} accessibilityState={{ selected: page.page === n }} onPress={() => onPage(n)} style={[styles.button, page.page === n && styles.current]}><Text style={[ui.bodyText, page.page === n && styles.currentText]}>{n}</Text></Pressable></View>)}
      <Pressable accessibilityRole="button" accessibilityLabel="Trang sau" disabled={page.page >= pages} onPress={() => onPage(page.page + 1)} style={[styles.button, page.page >= pages && styles.disabled]}><ChevronRight size={16} color="#655E70" /></Pressable>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingTop: 12 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  button: { minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#EBE6F0', borderRadius: 6 },
  current: { backgroundColor: '#E82435', borderColor: '#E82435' }, currentText: { color: '#FFF' }, disabled: { opacity: .4 },
});
