import { Star } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { formatReviewTime, type StoreReview } from '../../features/stores';
import { ui } from './StoreControls';

export function StoreReviews({ reviews }: { reviews: StoreReview[] }) {
  if (reviews.length === 0) return <View style={ui.empty}><Text style={ui.bodyText}>Chưa có đánh giá.</Text></View>;
  return <View style={styles.list}>{reviews.map(review => <View key={review.id} style={styles.review}>
    <View style={styles.header}>
      <View aria-hidden style={styles.avatar}><Text style={styles.initial}>{Array.from(review.displayName.trim())[0]?.toLocaleUpperCase('vi-VN') || 'K'}</Text></View>
      <View style={styles.customer}><Text style={styles.name}>{review.displayName}</Text><View accessible accessibilityLabel={review.rating ? `${review.rating} trên 5 sao` : 'Chưa có điểm đánh giá'} style={styles.stars}>{[1,2,3,4,5].map(star => <Star key={star} size={13} color="#FFA51A" fill={star <= review.rating ? '#FFA51A' : 'transparent'} strokeWidth={1.6} aria-hidden />)}</View></View>
    </View>
    {!!review.content && <Text style={styles.content}>{review.content}</Text>}
    {review.createdAt && <Text style={styles.time}>{formatReviewTime(review.createdAt)}</Text>}
    {review.reply && <View style={styles.reply}>
      <Text style={styles.replyTitle}>Phản hồi của {review.reply.storeName}</Text>
      <Text style={styles.replyContent}>{review.reply.content}</Text>
      <Text style={styles.replyTime}>{formatReviewTime(review.reply.updatedAt)}</Text>
    </View>}
  </View>)}</View>;
}
const styles = StyleSheet.create({
  list: { paddingHorizontal: 6, paddingBottom: 2 },
  review: { borderTopWidth: 1, borderTopColor: '#EAE6EE', paddingTop: 14, paddingBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFF0ED', justifyContent: 'center', alignItems: 'center' },
  initial: { fontSize: 14, fontWeight: '700', color: '#EF3B45' },
  customer: { flex: 1, minWidth: 0, gap: 3 },
  name: { fontSize: 12, lineHeight: 17, fontWeight: '500', color: '#282131' },
  stars: { flexDirection: 'row', gap: 2, alignItems: 'center' },
  content: { fontSize: 12, lineHeight: 19, color: '#423448', marginTop: 10 },
  time: { fontSize: 10, lineHeight: 15, color: '#91859C', marginTop: 12 },
  reply: { backgroundColor: '#F7F6F9', borderRadius: 8, borderLeftWidth: 2, borderLeftColor: '#EF3B45', padding: 10, marginTop: 9, gap: 6 },
  replyTitle: { fontSize: 11, lineHeight: 17, color: '#352A3E', fontWeight: '700' },
  replyContent: { fontSize: 12, lineHeight: 19, color: '#423448' },
  replyTime: { fontSize: 10, lineHeight: 15, color: '#91859C' },
});
