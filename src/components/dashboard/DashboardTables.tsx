import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Box, PackageOpen, ShoppingBag, Store } from 'lucide-react-native';
import { money, number, type RecentOrder, type TopProduct } from '../../features/dashboard';
import { DashboardPanel, panelStyles } from './DashboardPanel';

const orderStatuses: Record<string, { label: string; color: string; background: string }> = {
  PENDING: { label: 'Chờ duyệt', color: '#666775', background: '#F0F0F4' },
  CONFIRMED: { label: 'Đang xử lý', color: '#2765DA', background: '#EAF0FF' },
  READY: { label: 'Sẵn sàng giao', color: '#2765DA', background: '#EAF0FF' },
  SHIPPING: { label: 'Đang giao', color: '#B56B00', background: '#FFF0D8' },
  DELIVERED: { label: 'Hoàn thành', color: '#288347', background: '#E5F6E9' },
  COMPLETED: { label: 'Hoàn thành', color: '#288347', background: '#E5F6E9' },
  CANCELLED: { label: 'Đã hủy', color: '#D62937', background: '#FFE9EC' },
  REFUNDED: { label: 'Đã hoàn tiền', color: '#D62937', background: '#FFE9EC' },
  RETURNED: { label: 'Đã trả hàng', color: '#D62937', background: '#FFE9EC' },
};
const time = (date: string) => new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(date)).replace(',', '');

export function RecentOrders({ orders, onAll, onSelect, style }: { orders: RecentOrder[]; onAll: () => void; onSelect: (id: string) => void; style?: StyleProp<ViewStyle> }) {
  return <DashboardPanel title="Đơn hàng gần đây" action={onAll} style={style}>
    {orders.length === 0 ? <View style={panelStyles.empty}><ShoppingBag size={28} color="#D1CBD2" /><Text style={panelStyles.emptyText}>Chưa có đơn hàng trong khoảng thời gian này.</Text></View> : <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ minWidth: 560, flex: 1 }}>
        <View style={styles.tableHead}>{['Mã đơn hàng', 'Cửa hàng', 'Người mua', 'Giá trị', 'Trạng thái', 'Thời gian'].map((label, index) => <Text key={label} style={[styles.headText, { flex: [1, 1.2, 1.1, 0.95, 1, 1.2][index] }]}>{label}</Text>)}</View>
        {orders.map((order, i) => { const status = orderStatuses[order.status] ?? { label: order.status, color: '#666775', background: '#F0F0F4' }; return <Pressable key={order.id} accessibilityRole="button" accessibilityLabel={`Xem đơn ${order.code}, ${status.label}`} onPress={() => onSelect(order.id)} style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [styles.tableRow, i !== orders.length - 1 && styles.rowBorder, (hovered || pressed) && styles.rowHover]}>
          <Text numberOfLines={1} style={[styles.cell, styles.orderCode, { flex: 1 }]}>{order.code.startsWith('#') ? order.code : `#${order.code}`}</Text>
          <View style={styles.storeCell}><View style={[styles.storeIcon, { backgroundColor: ['#EF2834', '#D82030', '#E68132', '#D24E67', '#F0A11A'][i % 5] }]}><Store size={13} color="#FFFFFF" /></View><Text numberOfLines={1} style={styles.storeText}>{order.storeName}</Text></View>
          <Text numberOfLines={1} style={[styles.cell, { flex: 1.1 }]}>{order.buyerName}</Text>
          <Text numberOfLines={1} style={[styles.cell, { flex: 0.95 }]}>{money(order.amount)}</Text>
          <View style={{ flex: 1 }}><View style={[styles.status, { backgroundColor: status.background }]}><Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text></View></View>
          <Text numberOfLines={1} style={[styles.cell, styles.time, { flex: 1.2 }]}>{time(order.createdAt)}</Text>
        </Pressable>; })}
      </View>
    </ScrollView>}
  </DashboardPanel>;
}
function ProductRow({ product, index, onPress }: { product: TopProduct; index: number; onPress: () => void }) {
  const [failedImage, setFailedImage] = useState(false);
  const hasImage = /^https?:\/\//.test(product.imageUrl) && !failedImage;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${product.name}, đã bán ${product.sold}, ${money(product.price)}`} onPress={onPress} style={({ pressed }) => [styles.productRow, pressed && styles.rowHover]}>
    <View style={[styles.rank, { backgroundColor: ['#FFF4CC', '#F0F0F4', '#FBECE3', '#F5F4F6', '#F5F4F6'][index] }]}><Text style={[styles.rankText, { color: ['#CE9007', '#8A8D99', '#B47A52', '#9A9BA5', '#9A9BA5'][index] }]}>{index + 1}</Text></View>
    <View style={styles.productImage}>{hasImage ? <Image source={{ uri: product.imageUrl }} onError={() => setFailedImage(true)} style={{ width: 38, height: 38, borderRadius: 7 }} resizeMode="cover" accessible={false} /> : <Box size={22} color="#C7C1C8" />}</View>
    <View style={styles.productInfo}><Text numberOfLines={2} style={styles.productName}>{product.name}</Text><Text style={styles.sold}>Đã bán: {number(product.sold)}</Text></View>
    <Text style={styles.productPrice}>{money(product.price)}</Text>
  </Pressable>;
}
export function TopProducts({ products, onAll, onSelect, style }: { products: TopProduct[]; onAll: () => void; onSelect: (id: string) => void; style?: StyleProp<ViewStyle> }) {
  return <DashboardPanel title="Sản phẩm bán chạy" action={onAll} style={style}>{products.length === 0 ? <View style={panelStyles.empty}><PackageOpen size={28} color="#D1CBD2" /><Text style={panelStyles.emptyText}>Chưa có sản phẩm từ đơn hàng hoàn tất.</Text></View> : <View>{products.map((product, i) => <ProductRow key={product.id} product={product} index={i} onPress={() => onSelect(product.id)} />)}</View>}</DashboardPanel>;
}
const styles = StyleSheet.create({
  tableHead: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F4F7', borderRadius: 7, minHeight: 33, paddingHorizontal: 9, gap: 8 },
  headText: { fontSize: 10, color: '#777782', fontWeight: '600' },
  tableRow: { flexDirection: 'row', alignItems: 'center', minHeight: 42, paddingHorizontal: 9, gap: 8 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: '#F2F0F3' },
  rowHover: { backgroundColor: '#FFF7F7' },
  cell: { fontSize: 10, color: '#35353C' },
  orderCode: { color: '#E92230', fontWeight: '600' },
  storeCell: { flex: 1.2, flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  storeIcon: { width: 23, height: 23, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  storeText: { fontSize: 10, color: '#35353C', flex: 1 },
  status: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 15, alignSelf: 'flex-start' },
  statusText: { fontSize: 9, fontWeight: '500' },
  time: { color: '#71717D', fontSize: 9 },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 47 },
  rank: { width: 20, height: 22, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontSize: 11, fontWeight: '700' },
  productImage: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F6F5F7' },
  productInfo: { flex: 1, minWidth: 0, gap: 4 },
  productName: { fontSize: 11, lineHeight: 15, color: '#303038', fontWeight: '500' },
  sold: { fontSize: 10, color: '#8A8793' },
  productPrice: { color: '#E52330', fontSize: 11, fontWeight: '700' },
});
