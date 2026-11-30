import { useState, type ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, Package } from 'lucide-react-native';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { ui } from './StoreControls';
import { colors } from '../../theme';

export function StoreResourceLayout({ title, storeId, tab, storeName, onStorePress, loading, error, status, retry, children }: { title: string; storeId: string; tab: 'products' | 'orders'; storeName?: string; onStorePress?: () => void; loading: boolean; error: string; status: number; retry: () => void; children: ReactNode }) {
  const router = useRouter();
  const back = () => router.canGoBack() ? router.back() : router.replace({ pathname: '/stores', params: { storeId, tab } });
  return <ResourceLayout title={title} subtitle={storeName} onSubtitlePress={onStorePress} backLabel="Quay lại cửa hàng" onBack={back} loading={loading} error={error} status={status} retry={retry}>{children}</ResourceLayout>;
}
export function ResourceLayout({ title, subtitle, onSubtitlePress, onBack, backLabel, loading, error, status, retry, children, readOnly = true }: { title: string; subtitle?: string; readOnly?: boolean; onSubtitlePress?: () => void; onBack: () => void; backLabel: string; loading: boolean; error: string; status: number; retry: () => void; children: ReactNode }) {
  return <ScrollView style={resourceStyles.page} contentContainerStyle={resourceStyles.pageContent} keyboardShouldPersistTaps="handled">
    <View style={resourceStyles.pageHeader}><View style={resourceStyles.pageHeading}><Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} style={resourceStyles.back}><ArrowLeft size={18} color="#DB2C43" /></Pressable><View style={resourceStyles.flex}><Text role="heading" aria-level={1} style={resourceStyles.pageTitle}>{title}</Text>{!!subtitle && (onSubtitlePress ? <Pressable accessibilityRole="button" accessibilityLabel={`Xem shop ${subtitle}`} onPress={onSubtitlePress} style={({ pressed }) => [resourceStyles.shopLink, pressed && { opacity: .65 }]}><Text numberOfLines={2} style={resourceStyles.shopLinkText}>{subtitle}</Text><ArrowRight size={13} color={colors.primary} /></Pressable> : <Text style={ui.muted}>{subtitle}</Text>)}</View></View>{readOnly && <Text style={resourceStyles.readOnly}>Chỉ xem</Text>}</View>
    {loading ? <View style={resourceStyles.state}><ActivityIndicator color="#DB2C43" /><Text style={ui.muted}>Đang tải chi tiết…</Text></View> : error ? <View style={resourceStyles.state}><Text style={resourceStyles.panelTitle}>{status === 404 ? 'Không tìm thấy dữ liệu' : 'Chưa tải được chi tiết'}</Text><Text role="alert" style={ui.error}>{error}</Text><Pressable accessibilityRole="button" onPress={retry} style={ui.secondary}><Text style={ui.bodyText}>Thử lại</Text></Pressable></View> : children}
  </ScrollView>;
}
export function ResourcePanel({ title, children, style }: { title?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[resourceStyles.panel, style]}>{title && <Text role="heading" aria-level={2} style={resourceStyles.panelTitle}>{title}</Text>}{children}</View>;
}
export function ResourceField({ label, value, strong }: { label: string; value?: string | null; strong?: boolean }) {
  return <View style={resourceStyles.field}><Text style={ui.muted}>{label}</Text><Text selectable style={[resourceStyles.body, strong && resourceStyles.strong]}>{value || '—'}</Text></View>;
}
export function ResourceImage({ uri, label, size = 60 }: { uri: string; label: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  return <View style={[resourceStyles.image, { width: size, height: size }]}>{/^https?:\/\//i.test(uri) && !failed ? <Image source={{ uri }} accessibilityLabel={label} resizeMode="contain" onError={() => setFailed(true)} style={{ width: '100%', height: '100%' }} /> : <Package size={Math.min(32, size / 2)} color="#A398AD" />}</View>;
}
export const resourceStyles = StyleSheet.create({
  shopLink: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 28, paddingVertical: 3, borderRadius: 4 }, shopLinkText: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: colors.primary, flexShrink: 1 },
  page: { flex: 1, backgroundColor: '#F8F7FA' }, pageContent: { width: '100%', maxWidth: 1440, alignSelf: 'center', padding: 16, gap: 16, paddingBottom: 32 }, pageHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, pageHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }, pageTitle: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: '#352B3F' }, back: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center' }, readOnly: { fontSize: 11, color: '#85798E', backgroundColor: '#F0EDF3', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 },
  panel: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EDE9F0', borderRadius: 10, padding: 16, gap: 14, minWidth: 0 }, panelTitle: { fontSize: 15, lineHeight: 22, fontWeight: '600', color: '#352B3F' }, body: { fontSize: 12, lineHeight: 20, color: '#494052' }, strong: { fontWeight: '700', color: '#DB2C43' }, field: { gap: 4 }, row: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 }, flex: { flex: 1, minWidth: 0 }, column: { minWidth: 0, gap: 16 }, side: { width: 300, gap: 16 }, divider: { borderTopWidth: 1, borderTopColor: '#F0ECF3', paddingTop: 12, gap: 10 }, state: { backgroundColor: '#FFF', padding: 28, borderRadius: 10, gap: 14, alignItems: 'center' }, image: { backgroundColor: '#F8F7FA', borderWidth: 1, borderColor: '#F0ECF3', borderRadius: 7, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
