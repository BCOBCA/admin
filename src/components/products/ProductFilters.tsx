import { Filter, RotateCcw, Search } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ProductFilters as Filters, ProductPage } from '../../features/products';
import { colors } from '../../theme';
import { StoreSelect, ui } from '../stores/StoreControls';

export function ProductFilters({ value, data, error, onChange, onApply, onReset }: { value: Filters; data: ProductPage | null; error: string; onChange: (patch: Partial<Filters>) => void; onApply: () => void; onReset: () => void }) {
  return <View style={[ui.panel, s.panel]}>
    <View style={s.row}>
      <View style={[s.field, s.searchField]}><Text style={s.label}>Tìm kiếm sản phẩm</Text><View style={s.search}><Search size={16} color="#9C929F" /><TextInput accessibilityLabel="Tìm tên hoặc mã sản phẩm" placeholder="Tìm theo tên sản phẩm hoặc mã sản phẩm…" placeholderTextColor="#A39AA8" value={value.search} onChangeText={search => onChange({ search })} onSubmitEditing={onApply} maxLength={200} style={s.input} /></View></View>
      <View style={s.field}><Text style={s.label}>Shop</Text><StoreSelect label="" value={value.storeId} options={[{ key: '', label: 'Tất cả shop' }, ...(data?.stores ?? []).map(option => ({ key: option.id, label: option.name }))]} onChange={storeId => onChange({ storeId })} /></View>
      <View style={s.field}><Text style={s.label}>Danh mục</Text><StoreSelect label="" value={value.categoryId} options={[{ key: '', label: 'Tất cả danh mục' }, ...(data?.categories ?? []).map(option => ({ key: option.id, label: option.name }))]} onChange={categoryId => onChange({ categoryId })} /></View>
    </View>
    <View style={s.row}>
      <View style={s.field}><Text style={s.label}>Khoảng giá (đ)</Text><View style={s.row}><TextInput accessibilityLabel="Giá từ" placeholder="Từ" placeholderTextColor="#A39AA8" value={value.minPrice} onChangeText={minPrice => onChange({ minPrice })} keyboardType="numeric" maxLength={16} style={[s.priceInput, s.input]} /><Text style={ui.muted}>—</Text><TextInput accessibilityLabel="Giá đến" placeholder="Đến" placeholderTextColor="#A39AA8" value={value.maxPrice} onChangeText={maxPrice => onChange({ maxPrice })} keyboardType="numeric" maxLength={16} style={[s.priceInput, s.input]} /></View></View>
      <View style={s.field}><Text style={s.label}>Trạng thái</Text><StoreSelect label="" value={value.status} options={[{ key: 'all', label: 'Tất cả trạng thái' }, { key: 'active', label: 'Đang bật bán' }, { key: 'hidden', label: 'Tạm ẩn' }]} onChange={status => onChange({ status })} /></View>
      <View style={s.field}><Text style={s.label}>Tình trạng hàng</Text><StoreSelect label="" value={value.stock} options={[{ key: 'all', label: 'Tất cả' }, { key: 'available', label: 'Còn hàng' }, { key: 'out', label: 'Hết hàng' }, { key: 'low', label: 'Sắp hết (≤ 10)' }]} onChange={stock => onChange({ stock })} /></View>
      <View style={[s.row, s.buttons]}><Pressable accessibilityRole="checkbox" accessibilityState={{ checked: value.stock === 'out' }} onPress={() => onChange({ stock: value.stock === 'out' ? 'all' : 'out' })} style={s.checkRow}><View style={[s.checkbox, value.stock === 'out' && { borderColor: colors.primary, backgroundColor: colors.primary }]}><Text style={s.checkmark}>{value.stock === 'out' ? '✓' : ''}</Text></View><Text style={s.label}>Chỉ hiện hết hàng</Text></Pressable><Pressable accessibilityRole="button" onPress={onApply} style={[ui.primary, { backgroundColor: colors.primary }]}><Filter size={14} color="#FFF" /><Text style={ui.primaryText}>Lọc</Text></Pressable><Pressable accessibilityRole="button" onPress={onReset} style={ui.select}><RotateCcw size={13} color={colors.muted} /><Text style={ui.selectText}>Đặt lại</Text></Pressable></View>
    </View>
    {!!error && <Text role="alert" style={ui.error}>{error}</Text>}
  </View>;
}
const s = StyleSheet.create({
  panel: { padding: 20, gap: 18, borderRadius: 10 }, row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 }, field: { flexGrow: 1, flexBasis: 150, gap: 8 }, searchField: { flexBasis: 350, flexGrow: 2 }, label: { fontSize: 11, color: '#655A6B', fontWeight: '500' }, search: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#EDE9F0', borderRadius: 7, paddingHorizontal: 11, gap: 9, minHeight: 36 }, input: { minWidth: 0, flex: 1, fontSize: 12, color: colors.text, minHeight: 34 }, priceInput: { borderWidth: 1, borderColor: '#EDE9F0', borderRadius: 7, paddingHorizontal: 10, minWidth: 70 }, buttons: { alignSelf: 'flex-end', minHeight: 36 }, checkRow: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 36 }, checkbox: { width: 16, height: 16, borderWidth: 1, borderColor: '#D5CEDC', borderRadius: 4, alignItems: 'center', justifyContent: 'center' }, checkmark: { fontSize: 11, color: '#FFF' },
});
