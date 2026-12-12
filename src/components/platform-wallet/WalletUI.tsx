import type { ComponentType, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { colors } from '../../theme';

export const green = '#13834D', amber = '#A86708';
export type WalletIcon = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
export function WalletCard({ title, Icon, action, onAction, children }: { title: string; Icon: WalletIcon; action?: string; onAction?: () => void; children: ReactNode }) {
  return <View style={w.card}><View style={w.cardHead}><View style={w.row}><Icon size={17} color={colors.primary} /><Text role="heading" aria-level={2} style={w.cardTitle}>{title}</Text></View>{action && <Pressable accessibilityRole="button" onPress={onAction} style={w.linkButton}><Text style={w.link}>{action}</Text><ChevronRight size={13} color={colors.primary} /></Pressable>}</View>{children}</View>;
}
export function WalletButton({ label, Icon, onPress, secondary, disabled }: { label: string; Icon?: WalletIcon; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [w.button, secondary && w.secondary, (pressed || disabled) && { opacity: .6 }]}>{Icon && <Icon size={15} color={secondary ? colors.primary : '#FFF'} />}<Text style={[w.buttonText, secondary && { color: colors.primary }]}>{label}</Text></Pressable>;
}
export const w = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background }, content: { padding: 16, gap: 12, width: '100%', maxWidth: 1800, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 }, between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  heading: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, flexShrink: 1, minWidth: 0, maxWidth: '100%' }, title: { fontSize: 21, fontWeight: '700', color: colors.text },
  meta: { fontSize: 10, fontWeight: '500', color: colors.muted }, chip: { backgroundColor: '#ECECF1', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 5 },
  active: { backgroundColor: '#E9F7EE', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 5 }, activeText: { fontSize: 10, color: green, fontWeight: '600' },
  button: { minHeight: 38, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 7, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  secondary: { backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: '#F5D5D0' }, buttonText: { fontSize: 12, fontWeight: '600', color: '#FFF' },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 }, main: { flex: 1, minWidth: 0, gap: 12 }, aside: { width: 296, gap: 12 },
  card: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 10, overflow: 'hidden', minWidth: 0 },
  cardHead: { minHeight: 42, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  cardTitle: { fontSize: 13, fontWeight: '700', color: colors.text, flexShrink: 1 }, linkButton: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 3 }, link: { fontSize: 11, fontWeight: '600', color: colors.primary },
  inset: { padding: 12, paddingTop: 0, gap: 8 }, label: { fontSize: 11, color: colors.muted, lineHeight: 17 }, text: { fontSize: 12, color: colors.text, lineHeight: 19 }, strong: { fontSize: 12, fontWeight: '600', color: colors.text },
  summary: { padding: 8, gap: 8, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }, metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { flex: 1, minWidth: 145, padding: 10, gap: 6, borderRadius: 7 }, metricIcon: { width: 28, height: 28, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  metricValue: { fontSize: 22, fontWeight: '700', letterSpacing: -.5 }, metricLabel: { fontSize: 11, fontWeight: '500', color: colors.text },
  pending: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 6, backgroundColor: colors.primarySoft, flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  pendingText: { fontSize: 12, color: '#B3322E', fontWeight: '600' }, tabs: { flexDirection: 'row', gap: 5, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 9 },
  tab: { minHeight: 38, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 6 }, tabActive: { backgroundColor: colors.primary }, tabText: { fontSize: 12, color: colors.muted, fontWeight: '500' },
  smallMetric: { flex: 1, minWidth: 110, padding: 8, borderRadius: 6, gap: 4, borderWidth: 1, borderColor: '#F0EDF0' }, smallValue: { fontSize: 14, fontWeight: '700' },
  tableHead: { backgroundColor: '#F7F7FA', borderBottomWidth: 1, borderBottomColor: colors.border }, tableRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F0F0F4', gap: 10, minHeight: 44 },
  tableText: { fontSize: 11, color: colors.text, lineHeight: 17 }, badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5 }, badgeText: { fontSize: 10, fontWeight: '600' },
  divider: { height: 1, backgroundColor: colors.border }, totalRow: { margin: 10, padding: 8, backgroundColor: '#F5F5F9', borderRadius: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  empty: { padding: 20, alignItems: 'center', justifyContent: 'center', gap: 8 }, emptyText: { fontSize: 12, color: colors.muted, lineHeight: 20, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 7, minHeight: 42, paddingHorizontal: 12, fontSize: 12, color: colors.text }, field: { gap: 6 }, form: { gap: 15 },
  error: { color: '#BC3036', fontSize: 12, lineHeight: 20 }, notice: { backgroundColor: '#FFF7E8', borderWidth: 1, borderColor: '#F3E4C9', padding: 12, borderRadius: 7 },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, gap: 12 }, skeleton: { height: 14, borderRadius: 5, backgroundColor: '#ECECF1' },
});
