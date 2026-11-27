import { useRouter } from 'expo-router';
import { ChevronRight, Star } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { number } from '../../features/dashboard';
import { orderTime } from '../../features/storeOrders';
import { userHistoryLabel, userOrderList, type UserDetail, type UserSection } from '../../features/users';
import { ResourcePanel, resourceStyles as r } from '../stores/StoreResourceLayout';
import { StoreSectionPagination } from '../stores/StoreSectionPagination';
import { ui } from '../stores/StoreControls';
import { StoreOrders } from '../stores/StoreOrders';
import { UserAvatar, UserBadge } from './UserControls';

const titles = { orders: 'Đơn hàng đã mua', stores: 'Cửa hàng sở hữu', reviews: 'Đánh giá đã viết', history: 'Lịch sử xử lý' };
export function UserSections({ detail, tab, onPage }: { detail: UserDetail; tab: UserSection; onPage: (page: number) => void }) {
  const router = useRouter();
  const page = detail[tab];
  if (tab === 'orders') return <View style={styles.orders}><StoreOrders scope="user" detail={userOrderList(detail.orders.items)} onOpen={orderId => router.push({ pathname: '/users/[id]/orders/[orderId]', params: { id: detail.user.id, orderId } })} /><StoreSectionPagination page={page} onPage={onPage} /></View>;
  return <ResourcePanel title={`${titles[tab]} (${number(page.totalItems)})`}>
    {page.totalItems === 0 && <View style={ui.empty}><Text style={ui.bodyText}>Chưa có dữ liệu.</Text></View>}
    {tab === 'stores' && detail.stores.items.map(shop => <Pressable key={shop.id} accessibilityRole="link" accessibilityLabel={`Xem cửa hàng ${shop.name}`} onPress={() => router.push({ pathname: '/stores', params: { storeId: shop.id } })} style={({ pressed }) => [styles.entry, pressed && { opacity: .7 }]}><View style={r.row}><UserAvatar name={shop.name} uri={shop.logoUrl} size={48} /><View style={[r.flex, styles.copy]}><Text style={styles.title}>{shop.name}</Text><Text style={ui.muted}>@{shop.slug}</Text><View style={styles.tags}><UserBadge active={shop.active} /><UserBadge verified={shop.verified} /></View></View><ChevronRight size={18} color="#A398AD" /></View></Pressable>)}
    {tab === 'reviews' && detail.reviews.items.map(review => <View key={review.id} style={styles.entry}><View style={styles.between}><View style={styles.copy}><Text style={styles.title}>{review.productName || 'Sản phẩm'}</Text><Text style={ui.muted}>{review.storeName || '—'} · {orderTime(review.createdAt)}</Text></View><Text style={styles.visibility}>{review.visible ? 'Đang hiển thị' : 'Đã ẩn'}</Text></View><View accessible accessibilityLabel={`${review.rating} trên 5 sao`} style={styles.stars}>{[1, 2, 3, 4, 5].map(star => <Star key={star} size={15} color="#EAA025" fill={star <= review.rating ? '#EAA025' : 'transparent'} />)}</View><Text selectable style={r.body}>{review.content || 'Không có nội dung nhận xét.'}</Text>{!!review.replyContent && <View style={styles.reply}><Text style={styles.title}>Phản hồi cửa hàng</Text><Text selectable style={r.body}>{review.replyContent}</Text></View>}</View>)}
    {tab === 'history' && detail.history.items.map(event => <View key={event.id} style={styles.entry}><View style={styles.between}><Text style={styles.title}>{userHistoryLabel(event.action)}</Text><Text style={ui.muted}>{orderTime(event.createdAt)}</Text></View><Text style={ui.muted}>Thực hiện: {event.actorName}</Text>{!!event.reason && <Text selectable style={r.body}>{event.reason}</Text>}</View>)}
    <StoreSectionPagination page={page} onPage={onPage} />
  </ResourcePanel>;
}
const styles = StyleSheet.create({
  orders: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EDE9F0', borderRadius: 10, padding: 16 },
  entry: { paddingVertical: 14, gap: 12, borderTopWidth: 1, borderTopColor: '#F0ECF3' }, between: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }, copy: { gap: 4 }, title: { fontSize: 12, lineHeight: 19, fontWeight: '600', color: '#3A2E45' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, stars: { flexDirection: 'row', gap: 3 }, visibility: { fontSize: 10, color: '#96889F' }, reply: { borderLeftWidth: 2, borderLeftColor: '#F02B3E', backgroundColor: '#F8F7FA', borderRadius: 6, padding: 12, gap: 6 },
});
