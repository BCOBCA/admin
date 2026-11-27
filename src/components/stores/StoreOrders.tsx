import { useState } from 'react';
import { Package, ShoppingBag, Wallet } from 'lucide-react-native';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { money, number } from '../../features/dashboard';
import type { StoreDetail, StoreOrder, StorePreview } from '../../features/stores';
import { orderStatusInfo, orderTime, paymentMethodLabel, paymentStatusLabel } from '../../features/storeOrders';
import { ui } from './StoreControls';

const columns = [1.3, 1.1, 1.8, .9, 1, 1.15];
function Status({ status }: { status: string }) {
  const info = orderStatusInfo(status);
  return <View style={[styles.badge, styles[info.tone]]}><Text style={[styles.badgeText, styles[`${info.tone}Text`]]}>{info.label}</Text></View>;
}
function Thumbnail({ url, name }: { url: string; name: string }) {
  const [failed, setFailed] = useState(false);
  return <View style={styles.thumbnail}>{/^https?:\/\//.test(url) && !failed ? <Image accessibilityLabel={`Ảnh ${name}`} source={{ uri: url }} resizeMode="contain" onError={() => setFailed(true)} style={styles.image} /> : <Package size={19} color="#A398AD" />}</View>;
}
function OrderRow({ preview, order, desktop, onOpen, amountLabel }: { preview: StorePreview; order?: StoreOrder; desktop: boolean; onOpen: (id: string) => void; amountLabel: string }) {
  const identity = <View style={styles.copy}><Text selectable numberOfLines={1} style={styles.code}>{order?.code ?? preview.title}</Text><Text style={styles.secondary}>{preview.createdAt ? orderTime(preview.createdAt) : '—'}</Text></View>;
  const recipient = <View style={styles.copy}><Text numberOfLines={1} style={styles.body}>{order?.recipientName || '—'}</Text><Text selectable style={styles.secondary}>{order?.recipientPhone || '—'}</Text></View>;
  const product = <View style={styles.product}><Thumbnail key={order?.firstItem?.imageUrl ?? ''} url={order?.firstItem?.imageUrl ?? ''} name={order?.firstItem?.name ?? ''} /><View style={styles.productCopy}><Text numberOfLines={2} style={styles.body}>{order?.firstItem?.name || '—'}</Text><Text style={styles.secondary}>{order ? `${number(order.quantity)} sản phẩm · ${number(order.itemCount)} dòng hàng` : '—'}</Text></View></View>;
  const amount = <Text style={styles.amount}>{order ? money(order.totalAmount) : preview.value == null ? '—' : money(preview.value)}</Text>;
  const payment = <View style={styles.copy}><Text style={[styles.payment, order?.paymentStatus === 'PAID' && styles.paid]}>{paymentStatusLabel(order?.paymentStatus ?? '')}</Text><Text style={styles.secondary}>{paymentMethodLabel(order?.paymentMethod ?? '')}</Text></View>;
  const status = <Status status={order?.status ?? preview.subtitle} />;
  if (desktop) return <Pressable accessibilityRole="link" accessibilityLabel={`Xem chi tiết đơn ${order?.code ?? preview.title}`} onPress={() => onOpen(preview.id)} style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.row, (pressed || hovered) && styles.hovered]}>{[identity, recipient, product, amount, status, payment].map((cell, index) => <View key={index} style={[styles.cell, { flex: columns[index] }]}>{cell}</View>)}</Pressable>;
  return <Pressable accessibilityRole="link" accessibilityLabel={`Xem chi tiết đơn ${order?.code ?? preview.title}`} onPress={() => onOpen(preview.id)} style={({ pressed }) => [styles.mobileRow, pressed && styles.hovered]}>
    <View style={styles.mobileHeader}><View style={styles.grow}>{identity}</View>{status}</View>
    <View style={styles.mobileHeader}><View style={styles.grow}>{recipient}</View><View style={styles.mobileAmount}><Text style={styles.secondary}>{amountLabel}</Text>{amount}</View></View>
    {product}
    <View style={styles.paymentFooter}><Wallet size={14} color="#96899F" /><Text style={[styles.payment, order?.paymentStatus === 'PAID' && styles.paid]}>{paymentStatusLabel(order?.paymentStatus ?? '')}</Text><Text style={styles.method}>{paymentMethodLabel(order?.paymentMethod ?? '')}</Text></View>
  </Pressable>;
}

export function StoreOrders({ detail, onOpen, scope = 'store' }: { onOpen: (id: string) => void; detail: Pick<StoreDetail, 'orders' | 'orderDetails'>; scope?: 'store' | 'user' }) {
  const desktop = useWindowDimensions().width >= 1200;
  const amountLabel = scope === 'user' ? 'Tổng đơn hàng' : 'Giá trị của shop';
  return <View style={styles.section}>
    <View style={styles.heading}><Text role="heading" aria-level={2} style={styles.title}>Đơn hàng</Text><Text style={ui.muted}>Chỉ xem</Text></View>
    <Text style={styles.caption}>{scope === 'user' ? 'Đơn hàng đã mua · Hiển thị giá trị và sản phẩm của toàn bộ đơn hàng' : 'Đơn hàng trong kỳ đã chọn · Giá trị và sản phẩm thuộc cửa hàng này'}</Text>
    {detail.orders.length === 0 ? <View style={ui.empty}><ShoppingBag size={28} color="#A398AD" /><Text style={ui.bodyText}>{scope === 'user' ? 'Người dùng chưa có đơn hàng.' : 'Chưa có đơn hàng trong khoảng thời gian này.'}</Text></View> : <View style={desktop ? styles.table : styles.mobileList}>
      {desktop && <View style={styles.tableHeader}>{['Đơn hàng', 'Người nhận', 'Sản phẩm', amountLabel, 'Trạng thái', 'Thanh toán'].map((label, i) => <Text key={label} style={[styles.columnLabel, { flex: columns[i] }]}>{label}</Text>)}</View>}
      {detail.orders.map((preview, index) => <OrderRow key={preview.id} preview={preview} order={detail.orderDetails?.[index]} desktop={desktop} onOpen={onOpen} amountLabel={amountLabel} />)}
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  hovered: { backgroundColor: '#FFF8FA' },
  section: { gap: 10 }, heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { fontSize: 15, fontWeight: '700', color: '#352B3F', borderLeftWidth: 3, borderLeftColor: '#F0283B', paddingLeft: 8 }, caption: { fontSize: 11, lineHeight: 17, color: '#8B8494' },
  table: { borderWidth: 1, borderColor: '#EDE9F0', borderRadius: 8, overflow: 'hidden' }, tableHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F7F5F8', paddingHorizontal: 14, paddingVertical: 12, gap: 14 },
  columnLabel: { fontSize: 11, lineHeight: 16, fontWeight: '600', color: '#85798E', minWidth: 0 }, row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 88, paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F0ECF3' }, cell: { minWidth: 0 },
  copy: { gap: 5 }, code: { fontSize: 11, lineHeight: 17, fontWeight: '600', color: '#45394F' }, body: { fontSize: 12, lineHeight: 18, color: '#494052' }, secondary: { fontSize: 10, lineHeight: 16, color: '#95899F' },
  product: { flexDirection: 'row', alignItems: 'center', gap: 8 }, productCopy: { flex: 1, minWidth: 0, gap: 4 }, thumbnail: { width: 40, height: 40, backgroundColor: '#F8F7FA', borderWidth: 1, borderColor: '#F0ECF3', borderRadius: 6, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, image: { width: '100%', height: '100%' },
  amount: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: '#D92B40', fontVariant: ['tabular-nums'] },
  badge: { alignSelf: 'flex-start', borderRadius: 12, paddingVertical: 5, paddingHorizontal: 8 }, badgeText: { fontSize: 10, lineHeight: 14, fontWeight: '500' },
  success: { backgroundColor: '#EAF8EF' }, successText: { color: '#24894A' }, danger: { backgroundColor: '#FFF0F1' }, dangerText: { color: '#D24455' }, info: { backgroundColor: '#EDF4FF' }, infoText: { color: '#3971CA' }, pending: { backgroundColor: '#FFF7E7' }, pendingText: { color: '#B77F22' },
  payment: { fontSize: 10, lineHeight: 16, color: '#81758C' }, paid: { color: '#24894A' },
  mobileList: { gap: 10 }, mobileRow: { borderWidth: 1, borderColor: '#EDE9F0', borderRadius: 8, padding: 12, gap: 12 }, mobileHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }, grow: { flex: 1, minWidth: 0 }, mobileAmount: { alignItems: 'flex-end', gap: 4 },
  paymentFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, paddingTop: 9, borderTopWidth: 1, borderTopColor: '#F0ECF3' }, method: { fontSize: 10, lineHeight: 16, color: '#95899F', marginLeft: 'auto' },
});
