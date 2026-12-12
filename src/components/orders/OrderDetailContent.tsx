import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { money, number } from '../../features/dashboard';
import { orderStatusInfo, orderTime, paymentMethodLabel, paymentStatusLabel } from '../../features/storeOrders';
import { shipmentStatus, orderHistoryStatus } from '../../features/storeShipping';
import type { OrderDetails } from '../../features/storeResources';
import { ResourceField, ResourceImage, ResourcePanel, resourceStyles as r } from '../stores/StoreResourceLayout';
import { ui } from '../stores/StoreControls';
import { ShipmentRecheck } from './ShipmentRecheck';

const timestamp = (value: string | null) => value ? orderTime(value) : '—';
function PaymentAmount({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <View style={[styles.amountRow, strong && styles.amountTotal]}><Text style={[ui.muted, styles.amountLabel]}>{label}</Text><Text selectable style={[r.body, styles.amountValue, strong && r.strong]}>{value}</Text></View>;
}
function ShipmentField({ label, value }: { label: string; value: string }) {
  return <View style={styles.shipmentRow}><Text style={[ui.muted, styles.shipmentCell]}>{label}</Text><Text selectable style={[r.body, styles.shipmentCell, styles.shipmentValue]}>{value || '—'}</Text></View>;
}
export function OrderDetailContent({ order, scope = 'store' }: { order: OrderDetails & { shippingFee?: number; shippingDiscount?: number }; scope?: 'store' | 'user' }) {
  const wide = useWindowDimensions().width >= 1100;
  return <>
    <ResourcePanel><View style={r.wrap}><Text style={styles.status}>{orderStatusInfo(order.status).label}</Text><Text style={r.body}>{paymentStatusLabel(order.paymentStatus)}</Text></View>
      <View style={r.wrap}><ResourceField label="Mã đơn hàng" value={order.code} /><ResourceField label="Ngày đặt" value={timestamp(order.createdAt)} />{order.confirmedAt && <ResourceField label="Ngày xác nhận" value={timestamp(order.confirmedAt)} />}{order.completedAt && <ResourceField label="Ngày hoàn thành" value={timestamp(order.completedAt)} />}{order.cancelledAt && <ResourceField label="Ngày hủy" value={timestamp(order.cancelledAt)} />}</View>
    </ResourcePanel>
    <View style={wide ? r.row : r.column}>
      <View style={[r.column, wide && r.flex]}>
        <ResourcePanel title="Ghi chú của khách hàng"><Text selectable style={r.body}>{order.note.trim() || 'Khách hàng không để lại ghi chú.'}</Text></ResourcePanel>
        <ResourcePanel title={`${scope === 'user' ? 'Sản phẩm trong đơn' : 'Sản phẩm của cửa hàng'} (${number(order.itemCount)} dòng hàng)`}>
          {order.items.length === 0 && <Text style={ui.muted}>Chưa có thông tin sản phẩm.</Text>}
          {order.items.length < order.itemCount && <Text style={ui.muted}>Hiển thị {number(order.items.length)} / {number(order.itemCount)} dòng hàng.</Text>}
          {order.items.map(item => <View key={item.id} style={r.divider}>
            <View style={r.row}><ResourceImage uri={item.imageUrl} label={item.name} /><View style={r.flex}><Text style={r.panelTitle}>{item.name}</Text><Text selectable style={ui.muted}>SKU: {item.sku || '—'}</Text><Text style={ui.muted}>Phân loại: {item.variantName || '—'}</Text></View></View>
            <View style={r.wrap}><ResourceField label="Đơn giá × số lượng" value={`${money(item.unitPrice)} × ${number(item.quantity)}`} />{item.discount > 0 && <ResourceField label="Giảm giá" value={`−${money(item.discount)}`} />}<ResourceField label="Thành tiền" strong value={money(item.total)} /></View>
          </View>)}
        </ResourcePanel>
        <ResourcePanel title="Lịch sử xử lý đơn hàng">
          {order.history.length === 0 && <Text style={ui.muted}>Chưa có lịch sử xử lý.</Text>}
          {order.history.map((event, i) => <View key={`${event.createdAt}/${i}`} style={r.divider}><Text style={r.panelTitle}>{(orderHistoryStatus(event.newStatus) ?? orderStatusInfo(event.newStatus).label)}</Text><Text style={ui.muted}>{orderTime(event.createdAt)}</Text>{!!event.oldStatus && <Text style={ui.muted}>{(orderHistoryStatus(event.oldStatus) ?? orderStatusInfo(event.oldStatus).label)} → {(orderHistoryStatus(event.newStatus) ?? orderStatusInfo(event.newStatus).label)}</Text>}{!!event.note && <Text selectable style={r.body}>{event.note}</Text>}</View>)}
        </ResourcePanel>
      </View>
      <View style={wide ? r.side : r.column}>
        <ResourcePanel title="Thông tin nhận hàng"><ResourceField label="Người nhận" value={order.recipientName} /><ResourceField label="Số điện thoại" value={order.recipientPhone} /><ResourceField label="Địa chỉ giao hàng" value={order.shippingAddress} /></ResourcePanel>
        <ResourcePanel title="Thanh toán"><ResourceField label="Phương thức của đơn hàng" value={paymentMethodLabel(order.paymentMethod)} /><ResourceField label="Trạng thái thanh toán" value={paymentStatusLabel(order.paymentStatus)} />{order.paidAt && <ResourceField label="Ngày thanh toán" value={timestamp(order.paidAt)} />}<View style={r.divider}><Text style={ui.muted}>{scope === 'user' ? 'Giá trị toàn bộ đơn hàng' : 'Giá trị hàng thuộc cửa hàng này'}</Text><PaymentAmount label="Tiền hàng" value={money(order.subtotal)} /><PaymentAmount label="Giảm giá tiền hàng" value={`−${money(order.discount)}`} />{scope === 'user' && <><PaymentAmount label="Phí vận chuyển" value={money(order.shippingFee ?? 0)} /><PaymentAmount label="Giảm phí vận chuyển" value={`−${money(order.shippingDiscount ?? 0)}`} /></>}<PaymentAmount label={scope === 'user' ? 'Tổng đơn hàng' : 'Giá trị của shop'} strong value={money(order.totalAmount)} /></View></ResourcePanel>
        <ResourcePanel title="Vận chuyển của đơn hàng">
          {order.shipments.length === 0 && <Text style={ui.muted}>Chưa có thông tin vận chuyển.</Text>}
          {order.shipments.map(shipment => <View key={shipment.id} style={r.divider}><ShipmentField label="Đơn vị vận chuyển" value={shipment.carrier} /><ShipmentField label="Mã vận đơn" value={shipment.trackingCode} /><ShipmentField label="Trạng thái" value={shipmentStatus(shipment.status)} /><ShipmentField label="Bàn giao vận chuyển" value={timestamp(shipment.shippedAt)} /><ShipmentField label="Giao thành công" value={timestamp(shipment.deliveredAt)} />{shipment.carrier==='GHN'&&!!shipment.trackingCode&&<ShipmentRecheck id={shipment.id}/>}</View>)}
        </ResourcePanel>
      </View>
    </View>
  </>;
}
const styles = StyleSheet.create({
  status: { fontSize: 12, fontWeight: '600', color: '#D92B40', backgroundColor: '#FFF0F2', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  amountLabel: { flex: 1, minWidth: 0 }, amountValue: { textAlign: 'right', flexShrink: 0, fontVariant: ['tabular-nums'] },
  amountTotal: { borderTopWidth: 1, borderTopColor: '#F0ECF3', paddingTop: 12, marginTop: 2 },
  shipmentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 }, shipmentCell: { flex: 1, minWidth: 0 }, shipmentValue: { textAlign: 'right' },
});
