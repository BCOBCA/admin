import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { StoreDialog, StoreSelect } from '../stores/StoreControls';
import { ProgramButton } from './ProgramUi';
import { sponsorshipCalendarDays, vietnamDateInput } from '../../features/affiliate-management';
import { colors } from '../../theme';

function validValue(value: string) {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) return false;
  const date = new Date(`${value.replace(' ', 'T')}:00+07:00`);
  return Number.isFinite(date.getTime()) && vietnamDateInput(date.toISOString()) === value;
}
export function SponsorshipDateTimeField({ label, value, onChange, defaultValue = '', disabled = false }: { label: string; value: string; onChange: (value: string) => void; defaultValue?: string; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  return <View style={{ gap: 6 }}>
    <Text style={s.label}>{label}</Text>
    <View style={[s.inputRow, disabled && { opacity: .5 }]}>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} editable={!disabled} placeholder="Chọn ngày và giờ" placeholderTextColor={colors.muted} style={s.input} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Chọn ngày giờ ${label.toLowerCase()}`} accessibilityState={{ expanded: open, disabled }} disabled={disabled} onPress={() => setOpen(true)} style={({ pressed }) => [s.calendarButton, { opacity: pressed ? .6 : 1 }]}><CalendarDays size={18} color={colors.primary} /></Pressable>
    </View>
    <Text style={s.hint}>Giờ Việt Nam (UTC+7)</Text>
    {open && !disabled && <SponsorshipCalendar label={label} value={value} defaultValue={defaultValue} onClose={() => setOpen(false)} onApply={next => { onChange(next); setOpen(false); }} />}
  </View>;
}
function SponsorshipCalendar({ label, value, defaultValue, onClose, onApply }: { label: string; value: string; defaultValue: string; onClose: () => void; onApply: (value: string) => void }) {
  const [initial] = useState(() => validValue(value) ? value : validValue(defaultValue) ? defaultValue : vietnamDateInput(new Date().toISOString()));
  const [date, setDate] = useState(initial.slice(0, 10)), [month, setMonth] = useState(initial.slice(0, 7)), [hour, setHour] = useState(initial.slice(11, 13)), [minute, setMinute] = useState(initial.slice(14, 16));
  const chosen = `${date} ${hour}:${minute}`;
  const moveMonth = (offset: number) => {
    const next = new Date(`${month}-01T00:00:00Z`); next.setUTCMonth(next.getUTCMonth() + offset);
    if (next.getUTCFullYear() >= 1 && next.getUTCFullYear() <= 9999) setMonth(next.toISOString().slice(0, 7));
  };
  const monthLabel = new Date(`${month}-01T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC', month: 'long', year: 'numeric' });
  return <StoreDialog visible title={`Chọn ${label.toLowerCase()}`} onClose={onClose} maxWidth={390}>
    <View style={{ gap: 14 }}>
      <View style={s.monthHeader}>
        <Pressable accessibilityRole="button" accessibilityLabel="Tháng trước" onPress={() => moveMonth(-1)} style={s.monthButton}><ChevronLeft size={18} color={colors.text} /></Pressable>
        <Text accessibilityLiveRegion="polite" style={s.monthLabel}>{monthLabel}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Tháng sau" onPress={() => moveMonth(1)} style={s.monthButton}><ChevronRight size={18} color={colors.text} /></Pressable>
      </View>
      <View style={s.grid}>
        {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(day => <View key={day} style={s.weekday}><Text style={s.hint}>{day}</Text></View>)}
        {sponsorshipCalendarDays(month).map((day, index) => day === null ? <View key={`empty-${index}`} style={s.dayCell} /> : <View key={day} style={s.dayCell}><Pressable accessibilityRole="button" accessibilityLabel={`Chọn ngày ${day.split('-').reverse().join('/')}`} accessibilityState={{ selected: date === day }} onPress={() => setDate(day)} style={[s.day, date === day && { backgroundColor: colors.primary }]}><Text style={{ color: date === day ? '#FFF' : colors.text, fontSize: 12, fontWeight: date === day ? '700' : '400' }}>{Number(day.slice(-2))}</Text></Pressable></View>)}
      </View>
      <View style={s.timeRow}>
        <StoreSelect label="Giờ" value={hour} options={Array.from({ length: 24 }, (_, index) => ({ key: String(index).padStart(2, '0'), label: String(index).padStart(2, '0') }))} onChange={setHour} />
        <StoreSelect label="Phút" value={minute} options={Array.from({ length: 60 }, (_, index) => ({ key: String(index).padStart(2, '0'), label: String(index).padStart(2, '0') }))} onChange={setMinute} />
      </View>
      <Text style={s.hint}>Đã chọn: {date.split('-').reverse().join('/')} · {hour}:{minute} (UTC+7)</Text>
      <View style={s.actions}><ProgramButton secondary title="Hủy" onPress={onClose} /><ProgramButton title="Áp dụng" onPress={() => onApply(chosen)} /></View>
    </View>
  </StoreDialog>;
}
const s = StyleSheet.create({
  label: { fontSize: 12, lineHeight: 17, fontWeight: '600', color: colors.text }, hint: { color: colors.muted, fontSize: 11, lineHeight: 17 },
  inputRow: { minHeight: 40, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.surface }, input: { flex: 1, minWidth: 0, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13, lineHeight: 19, color: colors.text }, calendarButton: { width: 32, minHeight: 32, marginRight: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 6, backgroundColor: colors.primarySoft },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, monthButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: colors.background }, monthLabel: { fontSize: 14, fontWeight: '700', color: colors.text, textTransform: 'capitalize' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' }, weekday: { width: '14.285714%', alignItems: 'center', paddingVertical: 6 }, dayCell: { width: '14.285714%', minHeight: 38, alignItems: 'center', justifyContent: 'center' }, day: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  timeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }, actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});
