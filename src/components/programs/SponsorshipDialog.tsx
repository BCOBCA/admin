import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gift, History, X } from 'lucide-react-native';
import { colors } from '../../theme';

export function SponsorshipDialog({ title, subtitle, children, footer, onClose, busy = false, history = false, contentKey }: {
  title: string; subtitle: string; children: ReactNode; footer: ReactNode; onClose: () => void; busy?: boolean; history?: boolean; contentKey?: string;
}) {
  const { height } = useWindowDimensions();
  const Icon = history ? History : Gift;
  const close = () => { if (!busy) onClose(); };
  return <Modal visible transparent animationType="fade" onRequestClose={close}>
    <View style={s.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Đóng cửa sổ tài trợ" disabled={busy} onPress={close} style={StyleSheet.absoluteFill} />
      <View role="dialog" accessibilityViewIsModal accessibilityLabel={title} style={[s.dialog, { maxHeight: Math.max(240, height - 32) }]}>
        <View style={s.header}>
          <View style={s.icon}><Icon size={23} color={colors.primary} strokeWidth={1.8} /></View>
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}><Text role="heading" aria-level={2} style={s.title}>{title}</Text><Text style={s.subtitle}>{subtitle}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Đóng" disabled={busy} onPress={close} style={({ pressed }) => [s.close, { opacity: busy ? .4 : pressed ? .6 : 1 }]}><X size={19} color={colors.muted} /></Pressable>
        </View>
        <ScrollView key={contentKey} style={{ maxHeight: Math.max(160, height - 210), flexShrink: 1 }} contentContainerStyle={s.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        <View style={s.footer}>{footer}</View>
      </View>
    </View>
  </Modal>;
}

const s = StyleSheet.create({
  overlay: { flex: 1, padding: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#18202F66' },
  dialog: { width: '100%', maxWidth: 840, borderRadius: 16, backgroundColor: colors.surface, overflow: 'hidden', boxShadow: '0 20px 70px #10182824' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18, borderBottomWidth: 1, borderBottomColor: colors.border },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.primarySoft },
  title: { fontSize: 17, lineHeight: 23, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 12, lineHeight: 17, color: colors.muted },
  close: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: colors.background },
  body: { padding: 18, gap: 14 },
  footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 18, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: '#FAFBFC' },
});
