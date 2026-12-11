import { useState } from 'react';
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { dateRange, formatDate, presetLabels, validateRange, vietnamToday, type DateRange, type Preset } from '../../features/dashboard';

export function DateRangePicker({ range, preset, onChange, maxDate, maxDays=93, presets=['today','week','month','thisMonth','custom'],labels={} }: { range: DateRange; preset: Preset; maxDate?: string; maxDays?:number; presets?:Preset[]; labels?:Partial<Record<Preset,string>>; onChange: (range: DateRange, preset: Preset) => void }) {
  const [mode, setMode] = useState<'presets' | 'calendar' | null>(null);
  const [draft, setDraft] = useState(range);
  const [edge, setEdge] = useState<'from' | 'to'>('from');
  const [month, setMonth] = useState(range.to.slice(0, 7));
  const [error, setError] = useState('');
  const today = vietnamToday();
  const limit = maxDate ?? today;
  const [year, monthIndex] = month.split('-').map(Number);
  const first = new Date(Date.UTC(year, monthIndex - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();
  const openCalendar = () => { setDraft(range); setMonth(range.to.slice(0, 7)); setEdge('from'); setError(''); setMode('calendar'); };
  const moveMonth = (delta: number) => setMonth(new Date(Date.UTC(year, monthIndex - 1 + delta, 1)).toISOString().slice(0, 7));
  const choose = (date: string) => {
    setError('');
    if (edge === 'from') { setDraft({ from: date, to: date > draft.to ? date : draft.to }); setEdge('to'); }
    else { setDraft({ from: date < draft.from ? date : draft.from, to: date }); setEdge('from'); }
  };
  const apply = () => { const invalid = validateRange(draft.from, draft.to, limit, maxDays); setError(invalid); if (!invalid) { onChange(draft, 'custom'); setMode(null); } };
  return <>
    <View style={styles.filters}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Khoảng thời gian: ${labels[preset]??presetLabels[preset]}`} accessibilityState={{ expanded: mode === 'presets' }} onPress={() => setMode('presets')} style={styles.presetButton}><CalendarDays size={15} color="#6B6A77" /><Text style={styles.filterText}>{labels[preset]??presetLabels[preset]}</Text><ChevronDown size={13} color="#777581" /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Chọn ngày, từ ${formatDate(range.from)} đến ${formatDate(range.to)}`} onPress={openCalendar} style={styles.rangeButton}><CalendarDays size={15} color="#6B6A77" /><Text style={styles.filterText}>{formatDate(range.from)} – {formatDate(range.to)}</Text></Pressable>
    </View>
    <Modal visible={mode !== null} transparent animationType="fade" onRequestClose={() => setMode(null)}>
      <View style={styles.overlay}><Pressable accessibilityRole="button" accessibilityLabel="Đóng bộ lọc thời gian" style={StyleSheet.absoluteFill} onPress={() => setMode(null)} />
        <View role="dialog" accessibilityViewIsModal accessibilityLabel="Bộ lọc thời gian" style={styles.modal}>
          <View style={styles.modalHeading}><Text style={styles.modalTitle}>{mode === 'presets' ? 'Chọn thời gian' : 'Khoảng thời gian'}</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={() => setMode(null)} style={styles.iconButton}><X size={19} color="#777581" /></Pressable></View>
          {mode === 'presets' ? <ScrollView style={{maxHeight:420,flexShrink:1}}>{presets.map(item => <Pressable key={item} accessibilityRole="button" onPress={() => { if (item === 'custom') openCalendar(); else { onChange(dateRange(item), item); setMode(null); } }} style={[styles.presetOption, preset === item && styles.selectedOption]}><Text style={styles.optionText}>{labels[item]??presetLabels[item]}</Text>{preset === item && <Check size={16} color="#E92634" />}</Pressable>)}</ScrollView> : <>
            <View style={styles.dates}>{(['from', 'to'] as const).map(item => <Pressable key={item} accessibilityRole="button" onPress={() => setEdge(item)} style={[styles.dateBox, edge === item && styles.activeDate]}><Text style={styles.dateLabel}>{item === 'from' ? 'Từ ngày' : 'Đến ngày'}</Text><Text style={styles.dateValue}>{formatDate(draft[item])}</Text></Pressable>)}</View>
            <View style={styles.monthHeading}><Pressable accessibilityRole="button" accessibilityLabel="Tháng trước" disabled={month <= '2000-01'} onPress={() => moveMonth(-1)} style={styles.iconButton}><ChevronLeft size={18} color="#6B6A77" /></Pressable><Text style={styles.monthText}>Tháng {monthIndex}, {year}</Text><Pressable accessibilityRole="button" accessibilityLabel="Tháng sau" disabled={month >= limit.slice(0, 7)} onPress={() => moveMonth(1)} style={styles.iconButton}><ChevronRight size={18} color={month >= limit.slice(0, 7) ? '#D8D5DD' : '#6B6A77'} /></Pressable></View>
            <View style={styles.calendar}>{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(day => <View key={day} style={styles.dayCell}><Text style={styles.weekday}>{day}</Text></View>)}
              {Array.from({ length: Math.ceil((offset + length) / 7) * 7 }, (_, i) => {
                const day = i - offset + 1;
                if (day < 1 || day > length) return <View key={i} style={styles.dayCell} />;
                const date = `${month}-${String(day).padStart(2, '0')}`;
                const selected = date === draft.from || date === draft.to;
                return <Pressable key={i} accessibilityRole="button" accessibilityLabel={formatDate(date)} accessibilityState={{ selected, disabled: date > limit }} disabled={date > limit} onPress={() => choose(date)} style={[styles.dayCell, date >= draft.from && date <= draft.to && styles.between, selected && styles.selectedDay]}><Text style={[styles.dayText, date === today && { color: '#E92634', fontWeight: '700' }, date > limit && { color: '#D3D0D8' }, selected && { color: '#FFFFFF', fontWeight: '700' }]}>{day}</Text></Pressable>;
              })}
            </View>
            <Text style={styles.help}>Chọn ngày bắt đầu và ngày kết thúc, tối đa {maxDays} ngày.</Text>
            {!!error && <Text role="alert" style={styles.error}>{error}</Text>}
            <View style={styles.modalFooter}><Pressable accessibilityRole="button" onPress={() => setMode(null)} style={styles.cancel}><Text style={styles.cancelText}>Hủy</Text></Pressable><Pressable accessibilityRole="button" onPress={apply} style={styles.apply}><Text style={styles.applyText}>Áp dụng</Text></Pressable></View>
          </>}
        </View>
      </View>
    </Modal>
  </>;
}
const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, flexShrink: 1, maxWidth: '100%' },
  presetButton: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EDEAF0', borderRadius: 10, paddingHorizontal: 13, minWidth: 138 },
  rangeButton: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EDEAF0', borderRadius: 10, paddingHorizontal: 13 },
  filterText: { fontSize: 11, color: '#4B4A55', fontWeight: '500' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#18132144', padding: 16 },
  modal: { width: '100%', maxWidth: 370, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, boxShadow: '0px 12px 40px rgba(33, 20, 39, 0.15)' },
  modalHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#24232B' },
  iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  presetOption: { minHeight: 46, borderRadius: 8, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectedOption: { backgroundColor: '#FFF1F2' },
  optionText: { fontSize: 14, color: '#393741' },
  dates: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  dateBox: { flex: 1, padding: 10, borderWidth: 1, borderColor: '#EAE6EE', borderRadius: 9, gap: 5 },
  activeDate: { borderColor: '#EC3440', backgroundColor: '#FFF8F8' },
  dateLabel: { fontSize: 11, color: '#85808D' },
  dateValue: { fontSize: 13, fontWeight: '600', color: '#393741' },
  monthHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthText: { color: '#393741', fontSize: 13, fontWeight: '600' },
  calendar: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.285714%', height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  weekday: { fontSize: 11, color: '#9993A0' },
  dayText: { color: '#47414E', fontSize: 13 },
  between: { backgroundColor: '#FFF0F1' },
  selectedDay: { backgroundColor: '#ED2937' },
  help: { fontSize: 11, lineHeight: 17, color: '#918B99', marginTop: 12 },
  error: { fontSize: 12, color: '#CB2432', marginTop: 8 },
  modalFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 18 },
  cancel: { minHeight: 42, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: '#F5F3F6' },
  cancelText: { color: '#6D6575', fontSize: 13 },
  apply: { minHeight: 42, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: '#EA2937' },
  applyText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
});
