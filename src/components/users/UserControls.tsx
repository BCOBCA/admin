import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

export function UserAvatar({ name, uri, size = 36 }: { name: string; uri: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  return <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 3 }]}>{/^https?:\/\//i.test(uri) && !failed ? <Image accessibilityLabel={name} source={{ uri }} onError={() => setFailed(true)} style={{ width: '100%', height: '100%' }} /> : <Text style={[styles.initial, { fontSize: size * .4 }]}>{Array.from(name.trim())[0]?.toLocaleUpperCase('vi-VN') || '?'}</Text>}</View>;
}
export function UserBadge({ active, verified }: { active?: boolean; verified?: boolean }) {
  const positive = active ?? verified ?? false;
  return <View style={[styles.badge, positive ? styles.positive : active === false ? styles.locked : styles.neutral]}><Text style={[styles.badgeText, positive ? styles.positiveText : active === false ? styles.lockedText : styles.neutralText]}>{active === undefined ? verified ? 'Đã xác minh' : 'Chưa xác minh' : active ? 'Đang hoạt động' : 'Bị khóa'}</Text></View>;
}
const styles = StyleSheet.create({
  avatar: { backgroundColor: '#FFF0F2', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, initial: { color: '#D92B40', fontWeight: '700' },
  badge: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5 }, badgeText: { fontSize: 10, lineHeight: 14 },
  positive: { backgroundColor: '#EAF8EF' }, positiveText: { color: '#24894A' }, locked: { backgroundColor: '#FFF0F2' }, lockedText: { color: '#D92B40' }, neutral: { backgroundColor: '#F1EFF5' }, neutralText: { color: '#8A7D96' },
});
