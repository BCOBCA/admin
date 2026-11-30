import { useState } from 'react';
import { ChevronLeft, ChevronRight, Package, Star } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { money, number } from '../../features/dashboard';
import { productStatus, type ProductPage, type ProductRow } from '../../features/products';
import { colors } from '../../theme';
import { ResourceImage } from '../stores/StoreResourceLayout';
import { StoreSelect, ui } from '../stores/StoreControls';

export function ProductsTable({ data, performance, onView, onPage, onSize }: { data: ProductPage; performance: boolean; onView: (row: ProductRow) => void; onPage: (page: number) => void; onSize: (size: number) => void }) {
  const [tableWidth, setTableWidth] = useState(1000);
  const stacked = tableWidth < 700;
  const pages = Math.max(1, Math.ceil(data.totalItems / data.pageSize));
  const start = Math.max(1, Math.min(data.page - 2, pages - 4));
  const columns = performance ? ['Sản phẩm', 'Mã SP', 'Shop', 'Danh mục', 'Giá bán', 'Đã bán (kỳ)', 'Doanh thu (kỳ)', 'Đánh giá'] : ['Sản phẩm', 'Mã SP', 'Shop', 'Danh mục', 'Giá bán', 'Tồn khả dụng', 'Đã bán (kỳ)', 'Trạng thái', 'Ngày tạo'];
  return <>
      <View style={s.table} onLayout={event => setTableWidth(event.nativeEvent.layout.width)}>
        {!stacked && <View style={s.header}>{columns.map((title, index) => <Text key={title} numberOfLines={2} style={[s.cell, s.label, index === 0 && s.product, title === 'Mã SP' && s.codeCell, (title === 'Giá bán' || title === 'Doanh thu (kỳ)') && s.amountCell]}>{title}</Text>)}</View>}
        {data.items.map(row => stacked ? <CompactProductRow key={row.id} row={row} performance={performance} onView={onView} /> : <Pressable key={row.id} accessibilityRole="button" accessibilityLabel={`Xem chi tiết ${row.name}`} onPress={() => onView(row)} style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [s.row, hovered && s.hoveredRow, pressed && s.pressedRow]}>
          <View style={[s.cell, s.product, s.productLink]}><ResourceImage uri={row.imageUrl} label={row.name} size={36} /><Text numberOfLines={2} style={s.name}>{row.name}</Text></View>
          <Text numberOfLines={2} style={[s.cell, s.codeCell, s.sku]}>{row.sku || '—'}</Text>
          <Text numberOfLines={2} style={[s.cell, s.shop]}>{row.storeName}</Text>
          <Text numberOfLines={2} style={[s.cell, s.text]}>{row.categoryName || '—'}</Text>
          <Text numberOfLines={2} style={[s.cell, s.amountCell, s.price]}>{money(row.price)}</Text>
          {performance ? <>
            <Text style={[s.cell, s.text]}>{number(row.sold)}</Text><Text numberOfLines={2} style={[s.cell, s.amountCell, s.price]}>{money(row.revenue)}</Text>
            <View style={[s.cell, s.inline]}><Star size={12} color="#C18820" /><Text style={s.text}>{row.rating === null ? 'Chưa có' : `${number(row.rating, 1)} / 5`}</Text></View>
          </> : <>
            <Text style={[s.cell, s.text, row.availableStock === 0 && { color: colors.primary }]}>{number(row.availableStock)}</Text>
            <Text style={[s.cell, s.text]}>{number(row.sold)}</Text>
            <View style={s.cell}><View style={[s.badge, { backgroundColor: row.status !== 1 ? '#F0EDF3' : row.availableStock === 0 ? colors.primarySoft : '#EAF7EE' }]}><Text style={{ fontSize: 10, fontWeight: '600', color: row.status !== 1 ? '#6E6477' : row.availableStock === 0 ? '#C3303A' : '#238847' }}>{productStatus(row)}</Text></View></View>
            <Text style={[s.cell, s.text]}>{new Date(row.createdAt).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</Text>
          </>}
        </Pressable>)}
        {data.items.length === 0 && <View style={ui.empty}><Package size={30} color="#B4ABB9" /><Text style={s.emptyTitle}>Không tìm thấy sản phẩm</Text><Text style={ui.muted}>Thử đổi từ khóa hoặc đặt lại bộ lọc.</Text></View>}
      </View>
    <View style={s.footer}><View style={s.inline}><Text style={ui.muted}>Hiển thị</Text><StoreSelect label="" value={String(data.pageSize)} options={[10, 20, 50].map(size => ({ key: String(size), label: `${size} / trang` }))} onChange={value => onSize(Number(value))} /><Text style={ui.muted}>{data.totalItems === 0 ? 0 : (data.page - 1) * data.pageSize + 1}–{Math.min(data.page * data.pageSize, data.totalItems)} / {number(data.totalItems)}</Text></View>
      <View style={s.inline}><Pressable accessibilityRole="button" accessibilityLabel="Trang trước" disabled={data.page <= 1} onPress={() => onPage(data.page - 1)} style={[s.page, data.page <= 1 && s.disabled]}><ChevronLeft size={15} color={colors.muted} /></Pressable>{Array.from({ length: Math.min(5, pages) }, (_, index) => start + index).map(page => <Pressable key={page} accessibilityRole="button" accessibilityLabel={`Trang ${page}`} accessibilityState={{ selected: page === data.page }} onPress={() => onPage(page)} style={[s.page, page === data.page && s.selected]}><Text style={{ color: page === data.page ? '#FFF' : colors.text, fontSize: 12 }}>{page}</Text></Pressable>)}<Pressable accessibilityRole="button" accessibilityLabel="Trang sau" disabled={data.page >= pages} onPress={() => onPage(data.page + 1)} style={[s.page, data.page >= pages && s.disabled]}><ChevronRight size={15} color={colors.muted} /></Pressable></View>
    </View>
  </>;
}
function CompactProductRow({ row, performance, onView }: { row: ProductRow; performance: boolean; onView: (row: ProductRow) => void }) {
  const fields = [
    ['Mã SP', row.sku || '—'], ['Shop', row.storeName], ['Danh mục', row.categoryName || '—'], ['Giá bán', money(row.price)],
    ...(performance ? [['Đã bán (kỳ)', number(row.sold)], ['Doanh thu (kỳ)', money(row.revenue)], ['Đánh giá', row.rating === null ? 'Chưa có' : `${number(row.rating, 1)} / 5`]]
      : [['Tồn khả dụng', number(row.availableStock)], ['Đã bán (kỳ)', number(row.sold)], ['Trạng thái', productStatus(row)], ['Ngày tạo', new Date(row.createdAt).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })]]),
  ];
  return <Pressable accessibilityRole="button" accessibilityLabel={`Xem chi tiết ${row.name}`} onPress={() => onView(row)} style={({ pressed }) => [s.compactRow, pressed && s.pressedRow]}>
    <View style={s.productLink}><ResourceImage uri={row.imageUrl} label={row.name} size={36} /><Text numberOfLines={2} style={s.name}>{row.name}</Text></View>
    <View style={s.compactFields}>{fields.map(([label, value]) => <View key={label} style={s.compactField}><Text style={s.label}>{label}</Text><Text numberOfLines={2} style={label === 'Shop' ? s.shop : s.text}>{value}</Text></View>)}</View>
  </Pressable>;
}
const s = StyleSheet.create({
  table: { width: '100%', minWidth: 0 },
  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F7FA', minHeight: 42, borderBottomWidth: 1, borderBottomColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 76, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1EEF3' },
  hoveredRow: { backgroundColor: '#FFF8F7' }, pressedRow: { backgroundColor: colors.primarySoft },
  cell: { flexBasis: 0, flexGrow: 1, paddingHorizontal: 8, flexShrink: 1, minWidth: 0 }, product: { flexGrow: 2.6 }, codeCell: { flexGrow: 1.5 }, amountCell: { flexGrow: 1.3 }, productLink: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  compactRow: { padding: 14, gap: 14, borderBottomWidth: 1, borderBottomColor: '#F1EEF3' }, compactFields: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, compactField: { flexBasis: '45%', flexGrow: 1, minWidth: 0, gap: 4 },
  label: { fontSize: 10, color: '#69616F', fontWeight: '600' }, text: { fontSize: 11, color: '#554D5F', lineHeight: 18 }, name: { fontSize: 12, fontWeight: '600', color: '#3C303F', flex: 1, lineHeight: 18 },
  sku: { fontSize: 10, color: '#8B8191' }, price: { fontSize: 11, fontWeight: '600', color: '#392F40' }, shop: { fontSize: 11, color: colors.primary, fontWeight: '500', lineHeight: 17 },
  badge: { paddingVertical: 5, paddingHorizontal: 8, borderRadius: 5, alignSelf: 'flex-start' }, inline: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16, padding: 18 }, page: { minWidth: 30, height: 32, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 6, borderWidth: 1, borderColor: colors.border }, selected: { backgroundColor: colors.primary, borderColor: colors.primary }, disabled: { opacity: .35 }, emptyTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
});
