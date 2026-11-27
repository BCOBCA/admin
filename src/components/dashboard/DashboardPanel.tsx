import type { PropsWithChildren } from 'react';
import { ArrowRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

export function DashboardPanel({ title, action, children, style }: PropsWithChildren<{ title: string; action?: () => void; style?: StyleProp<ViewStyle> }>) {
  return <View style={[panelStyles.panel, style]}>
    <View style={panelStyles.heading}><View style={panelStyles.headingTitle}><View style={panelStyles.accent} /><Text role="heading" aria-level={2} style={panelStyles.title}>{title}</Text></View>
      {action && <Pressable accessibilityRole="button" onPress={action} style={panelStyles.action}><Text style={panelStyles.actionText}>Xem tất cả</Text><ArrowRight size={13} color="#EC252F" /></Pressable>}
    </View>{children}
  </View>;
}
export const panelStyles = StyleSheet.create({
  panel: { backgroundColor: '#FFFFFF', borderRadius: 16, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 16, borderWidth: 1, borderColor: '#F0EDF1', boxShadow: '0px 4px 20px rgba(48, 27, 47, 0.035)', minWidth: 0 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12, minHeight: 28 },
  headingTitle: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, gap: 7 },
  accent: { width: 3, height: 13, borderRadius: 2, backgroundColor: '#EF2634' },
  title: { fontSize: 14, fontWeight: '700', color: '#1F2027', flexShrink: 1 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 },
  actionText: { color: '#E51D29', fontSize: 11, fontWeight: '500' },
  empty: { minHeight: 172, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20 },
  emptyText: { color: '#7D7D8A', fontSize: 12, lineHeight: 19, textAlign: 'center' },
});
