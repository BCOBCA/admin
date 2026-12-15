import { useState } from 'react';
import { CalendarDays, Check, ChevronDown, Store as StoreIcon, X } from 'lucide-react-native';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { StoreRow } from '../../features/stores';
import { statusLabels } from '../../features/stores';
import { colors } from '../../theme';

export function StoreLogo({ store, size = 32 }: { store: Pick<StoreRow, 'name' | 'logoUrl'>; size?: number }) {
  const [failed, setFailed] = useState(false);
  return <View style={[ui.logo, { width: size, height: size, borderRadius: size / 5 }]}>{/^https?:\/\//.test(store.logoUrl) && !failed ? <Image source={{ uri: store.logoUrl }} onError={() => setFailed(true)} style={{ width: size, height: size, borderRadius: size / 5 }} /> : store.name.trim() ? <Text style={{ color: '#FFF', fontWeight: '800', fontSize: size * .55 }}>{store.name.trim()[0].toUpperCase()}</Text> : <StoreIcon size={size / 2} color="#FFF" />}</View>;
}
export function StoreBadge({ status, verified }: { status?: StoreRow['status']; verified?: boolean }) {
  const color = status === 'inactive' ? '#EA3544' : status === 'pending' ? '#C48B20' : verified === false ? '#82808F' : '#23A45C';
  const backgroundColor = status === 'inactive' ? '#FFEBEF' : status === 'pending' ? '#FFF5DF' : verified === false ? '#F0EFF5' : '#E6F7EC';
  return <View style={[ui.badge, { backgroundColor }]}>{verified && <Check size={10} color={color} />}<Text style={[ui.badgeText, { color }]}>{status ? statusLabels[status] : verified ? 'Đã xác minh' : 'Chưa xác minh'}</Text></View>;
}
export function StoreSelect({ label, value, options, onChange, layout = 'list', accessibilityLabel }: { label: string; value: string; options: { key: string; label: string }[]; onChange: (value: string) => void; layout?: 'list' | 'month' | 'year'; accessibilityLabel?: string }) {
  const [open, setOpen] = useState(false);
  const period = layout !== 'list';
  if (period) return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${options.find(o => o.key === value)?.label ?? ''}`} aria-expanded={open} onPress={() => setOpen(true)} style={({ pressed }) => [ui.periodSelect, open && ui.periodSelectOpen, pressed && { opacity: .75 }]}>
      <CalendarDays size={16} color={open ? colors.primary : colors.muted} aria-hidden /><Text style={ui.periodLabel}>{label}</Text><Text style={ui.periodValue}>{options.find(o => o.key === value)?.label}</Text><ChevronDown size={14} color={colors.muted} aria-hidden />
    </Pressable>
    <StoreDialog visible={open} title={layout === 'month' ? 'Chọn tháng' : 'Chọn năm'} maxWidth={400} onClose={() => setOpen(false)}>
      <Text style={ui.periodHint}>{layout === 'month' ? 'Xem dữ liệu theo tháng' : 'Xem dữ liệu theo năm'}</Text>
      <View role="radiogroup" accessibilityLabel={label} style={ui.periodGrid}>{options.map(o => {
        const selected = value === o.key;
        return <Pressable key={o.key} accessibilityRole="radio" accessibilityLabel={layout === 'month' ? `Tháng ${Number(o.key)}` : `Năm ${o.key}`} aria-checked={selected} onPress={() => { onChange(o.key); setOpen(false); }} style={({ pressed }) => [ui.periodCell, selected && ui.periodCellSelected, pressed && { opacity: .7 }]}>
          <Text style={[ui.periodCellText, selected && ui.periodCellTextSelected]}>{layout === 'month' ? `Tháng ${Number(o.key)}` : o.key}</Text>
          {selected && <View style={ui.periodCheck}><Check size={11} color={colors.primary} strokeWidth={3} aria-hidden /></View>}
        </Pressable>;
      })}</View>
    </StoreDialog>
  </>;
  return <><Pressable accessibilityRole="button" accessibilityLabel={`${accessibilityLabel || label || 'Khoảng thời gian'}: ${options.find(o => o.key === value)?.label ?? ''}`} accessibilityState={{ expanded: open }} onPress={() => setOpen(true)} style={ui.select}><Text style={ui.selectText}>{label}{label ? ': ' : ''}{options.find(o => o.key === value)?.label}</Text><ChevronDown size={12} color="#85808E" /></Pressable>
    <StoreDialog visible={open} title={label || 'Lựa chọn'} onClose={() => setOpen(false)}>{options.map(o => <Pressable key={o.key} accessibilityRole="radio" accessibilityState={{ checked: value === o.key }} onPress={() => { onChange(o.key); setOpen(false); }} style={ui.option}><Text style={ui.bodyText}>{o.label}</Text>{value === o.key && <Check size={16} color="#ED293B" />}</Pressable>)}</StoreDialog></>;
}
export function StoreDialog({ visible, title, onClose, children, maxWidth=520,contentKey }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode;maxWidth?:number;contentKey?:string }) {
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}><View style={ui.overlay}><Pressable accessibilityRole="button" accessibilityLabel="Đóng hộp thoại" style={StyleSheet.absoluteFill} onPress={onClose} /><View role="dialog" accessibilityViewIsModal accessibilityLabel={title} style={[ui.dialog,{maxWidth}]}><View style={ui.dialogHeader}><Text style={ui.dialogTitle}>{title}</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={onClose} style={ui.iconButton}><X size={18} color="#777381" /></Pressable></View><ScrollView key={contentKey} style={{ maxHeight: 560,flexShrink:1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{children}</ScrollView></View></View></Modal>;
}
export const ui = StyleSheet.create({
  periodSelect: { minHeight: 42, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 8 },
  periodSelectOpen: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  periodLabel: { fontSize: 12, color: colors.muted },
  periodValue: { fontSize: 13, fontWeight: '600', color: colors.text },
  periodHint: { fontSize: 12, lineHeight: 18, color: colors.muted, marginBottom: 16 },
  periodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 2 },
  periodCell: { width: '31%', minHeight: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.surface },
  periodCellSelected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  periodCellText: { fontSize: 13, fontWeight: '500', color: colors.text },
  periodCellTextSelected: { color: colors.primary, fontWeight: '700' },
  periodCheck: { position: 'absolute', top: 4, right: 4 },
  panel: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EEEBF1', borderRadius: 14, boxShadow: '0 3px 15px rgba(48, 27, 47, .035)', minWidth: 0 },
  logo: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#E92032' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 3, alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 4, borderRadius: 14 },
  badgeText: { fontSize: 9, fontWeight: '600' },
  bodyText: { fontSize: 12, color: '#3A3641', lineHeight: 19 },
  muted: { fontSize: 11, color: '#8B8494', lineHeight: 17 },
  select: { borderWidth: 1, borderColor: '#EDE9F0', borderRadius: 7, minHeight: 34, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#FFF' },
  selectText: { fontSize: 10, color: '#56505F' },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, minHeight: 44, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#F6F3F7' },
  iconButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 6 },
  overlay: { flex: 1, backgroundColor: '#17102066', alignItems: 'center', justifyContent: 'center', padding: 16 },
  dialog: { width: '100%', maxWidth: 520, maxHeight: '90%', backgroundColor: '#FFF', borderRadius: 16, padding: 20 },
  dialogHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 },
  dialogTitle: { fontSize: 17, color: '#29232F', fontWeight: '700', flex: 1 },
  primary: { minHeight: 38, paddingHorizontal: 14, backgroundColor: '#E82032', borderRadius: 7, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 7 },
  primaryText: { fontSize: 12, color: '#FFF', fontWeight: '600' },
  secondary: { minHeight: 38, paddingHorizontal: 14, backgroundColor: '#F6F3F7', borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  error: { color: '#CF293E', backgroundColor: '#FFF0F2', padding: 12, borderRadius: 8, fontSize: 12, lineHeight: 18 },
  empty: { padding: 30, alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 160 },
});
