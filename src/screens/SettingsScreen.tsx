import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Check, Info, Pencil, Percent, Save, Settings, ShieldCheck } from 'lucide-react-native';
import { StoreDialog } from '../components/stores/StoreControls';
import { api } from '../services/api';
import { ApiError } from '../services/client';
import { useCaseData } from '../features/useCaseData';
import { feePercent, parseFeePercent, platformFeeInput, PLATFORM_FEE_PATH, readPlatformFee, type PlatformFeeSettings } from '../features/settings';
import { colors } from '../theme';

const money = (value: number) => `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value)} đ`;
const date = (value: string) => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value));

function Action({ title, onPress, disabled, secondary = false }: { title: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={disabled} accessibilityState={{ disabled: !!disabled }} onPress={onPress}
    style={({ pressed }) => [s.action, { backgroundColor: secondary ? colors.surface : colors.primary, borderColor: secondary ? colors.border : colors.primary, opacity: disabled ? .45 : pressed ? .8 : 1 }]}>
    {!secondary && <Save size={15} color="#FFF" aria-hidden />}<Text style={{ color: secondary ? colors.text : '#FFF', fontSize: 12, fontWeight: '600' }}>{title}</Text>
  </Pressable>;
}

export default function SettingsScreen() {
  const wide = useWindowDimensions().width >= 1100;
  const [revision, setRevision] = useState(0);
  const query = useCaseData(PLATFORM_FEE_PATH, readPlatformFee, revision);
  const [saved, setSaved] = useState<PlatformFeeSettings | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [editing, setEditing] = useState(false), [busy, setBusy] = useState(false), [conflict, setConflict] = useState(false);
  const [error, setError] = useState(''), [message, setMessage] = useState('');
  const lock = useRef(false);
  const current = saved ?? query.data;
  const input = draft ?? (current ? feePercent(current.platformFeeRate) : '');
  let next: number | undefined, validation = '';
  try { next = parseFeePercent(input); } catch (e) { if (draft !== null) validation = (e as Error).message; }
  const changed = !!current && next !== undefined && next !== current.platformFeeRate;
  const canSave = changed && !busy && !conflict;
  const reload = () => {
    if (lock.current) return;
    setSaved(null); setDraft(null); setEditing(false); setConflict(false); setError(''); setMessage(''); setRevision(v => v + 1);
  };
  const openEditor = () => {
    if (lock.current || !current) return;
    setDraft(feePercent(current.platformFeeRate)); setConflict(false); setError(''); setMessage(''); setEditing(true);
  };
  const closeEditor = () => {
    if (lock.current) return;
    setEditing(false); setDraft(null); setConflict(false); setError('');
  };
  const save = async () => {
    if (lock.current || !current || !canSave || !editing) return;
    lock.current = true; setBusy(true); setError(''); setMessage('');
    try {
      const result = readPlatformFee(await api.request(PLATFORM_FEE_PATH, 'PUT', platformFeeInput(input, current)));
      setSaved(result); setDraft(null); setEditing(false);
      setMessage(`Đã lưu phí sàn ${feePercent(result.platformFeeRate)}%. Mức phí mới áp dụng cho đơn tạo sau thời điểm cập nhật.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chưa lưu được phí sàn. Vui lòng thử lại.');
      if (e instanceof ApiError && e.status === 409) setConflict(true);
    } finally { lock.current = false; setBusy(false); }
  };

  return <><ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: wide ? 16 : 12, gap: 12, width: '100%', maxWidth: 1120, alignSelf: 'center' }}>
    <View style={{ gap: 4 }}><View style={s.row}><Settings size={21} color={colors.primary} aria-hidden /><Text accessibilityRole="header" style={s.title}>Cài đặt hệ thống</Text></View><Text style={s.muted}>Quản lý các thông số vận hành của sàn.</Text></View>
    <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'flex-start', gap: 12 }}>
      <View style={[s.panel, { flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0 }]}>
        <View style={[s.row, { alignItems: 'flex-start' }]}><View style={s.icon}><Percent size={18} color={colors.primary} aria-hidden /></View><View style={{ flex: 1, gap: 3 }}><View style={s.between}><Text accessibilityRole="header" style={s.subtitle}>Phí sàn</Text>{current && <Pressable accessibilityRole="button" accessibilityLabel="Chỉnh sửa phí" accessibilityState={{ disabled: busy }} disabled={busy} onPress={openEditor} hitSlop={6} style={({ pressed }) => [s.editIcon, { backgroundColor: pressed ? colors.primarySoft : 'transparent', opacity: busy ? .45 : 1 }]}><Pencil size={18} color={colors.primary} aria-hidden /></Pressable>}</View><Text style={s.muted}>Tỷ lệ phí dùng để tính phần phí sàn trên đơn hàng.</Text></View></View>
        {query.loading && !current && <ActivityIndicator accessibilityLabel="Đang tải cấu hình phí sàn" color={colors.primary} style={{ padding: 28 }} />}
        {!!query.error && !current && <View style={{ gap: 12 }}><Text accessibilityRole="alert" style={s.error}>{query.error}</Text><Action title="Thử tải lại" onPress={reload} secondary /></View>}
        {current && <>
          <View style={s.current}><View style={{ flex: 1, gap: 5 }}><Text style={s.muted}>Mức phí hiện tại</Text><Text style={s.rate}>{feePercent(current.platformFeeRate)}<Text style={{ fontSize: 20 }}> %</Text></Text></View><View style={s.badge}><Check size={12} color="#247653" aria-hidden /><Text style={{ color: '#247653', fontSize: 11, fontWeight: '600' }}>Đang áp dụng</Text></View></View>
          {!!message && <View style={s.success}><Check size={17} color="#247653" aria-hidden /><Text accessibilityLiveRegion="polite" style={{ color: '#247653', fontSize: 13, lineHeight: 20, flex: 1 }}>{message}</Text></View>}
          <Text style={s.note}>{current.updatedAt ? `Cập nhật lúc ${date(current.updatedAt)}` : 'Chưa có lần cập nhật cấu hình.'}</Text>
        </>}
      </View>
      <View style={[s.panel, { width: wide ? 264 : '100%', gap: 12 }]}><View style={s.row}><ShieldCheck size={18} color={colors.primary} aria-hidden /><Text style={s.label}>Phạm vi áp dụng</Text></View><Text style={s.body}>Mỗi đơn lưu riêng mức phí sàn tại thời điểm tạo đơn.</Text><Text style={s.muted}>Thay đổi tại đây không tính lại phí của đơn cũ hoặc các khoản đã quyết toán.</Text><View style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 12, gap: 6 }}><Info size={16} color={colors.muted} aria-hidden /><Text style={s.note}>Đây là tỷ lệ phí của sàn, không bao gồm phí vận chuyển hoặc phí của cổng thanh toán.</Text></View></View>
    </View>
  </ScrollView>
    <StoreDialog visible={editing && !!current} title="Chỉnh sửa phí sàn" onClose={closeEditor}>
      {current && <View style={{ gap: 15 }}>
        <Text style={s.muted}>Mức phí hiện tại: <Text style={s.label}>{feePercent(current.platformFeeRate)}%</Text></Text>
        <View style={{ gap: 8 }}><Text style={s.label}>Tỷ lệ phí sàn mới</Text><View style={[s.inputRow, !!validation && { borderColor: colors.primary }]}><TextInput autoFocus accessibilityLabel="Tỷ lệ phí sàn mới (%)" keyboardType="decimal-pad" maxLength={12} editable={!busy && !conflict} value={input} onChangeText={value => { setDraft(value); setError(''); }} style={s.input} /><Text style={{ fontSize: 16, color: colors.muted }}>%</Text></View><Text style={validation ? s.error : s.muted} accessibilityLiveRegion="polite">{validation || 'Từ 0 đến 100%, tối đa 2 chữ số thập phân. Ví dụ: 5,25%.'}</Text></View>
        <View style={s.example}><Text style={s.label}>Ví dụ cách tính</Text><View style={s.between}><Text style={s.muted}>Giá trị tính phí giả định</Text><Text style={s.value}>1.000.000 đ</Text></View><View style={s.between}><Text style={s.muted}>Phí sàn{next !== undefined ? ` (${feePercent(next)}%)` : ''}</Text><Text style={[s.value, { color: colors.primary }]}>{next === undefined ? '—' : money(1000000 * next)}</Text></View><Text style={s.note}>Áp dụng cho đơn tạo sau khi lưu. Các đơn đã tạo giữ nguyên mức phí gốc.</Text></View>
        {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
        {conflict && <Action title="Tải cấu hình mới nhất" onPress={reload} secondary />}
        <View style={[s.row, { justifyContent: 'flex-end' }]}><Action title="Hủy" secondary disabled={busy} onPress={closeEditor} /><Action title={busy ? 'Đang lưu…' : 'Lưu'} disabled={!canSave} onPress={() => void save()} /></View>
      </View>}
    </StoreDialog>
  </>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  panel: { padding: 14, gap: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  title: { fontSize: 21, lineHeight: 28, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 15, lineHeight: 21, fontWeight: '700', color: colors.text },
  body: { fontSize: 13, lineHeight: 20, color: colors.text },
  label: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: colors.text },
  muted: { fontSize: 12, lineHeight: 18, color: colors.muted, flexShrink: 1 },
  note: { fontSize: 11, lineHeight: 17, color: colors.muted },
  error: { fontSize: 13, lineHeight: 20, color: colors.primary },
  value: { fontSize: 13, fontWeight: '600', color: colors.text },
  icon: { padding: 8, borderRadius: 7, backgroundColor: colors.primarySoft },
  editIcon: { width: 32, height: 32, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  current: { padding: 12, borderRadius: 7, backgroundColor: '#F7F7FA', flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  rate: { fontSize: 26, lineHeight: 34, fontWeight: '700', color: colors.text },
  badge: { flexDirection: 'row', gap: 5, alignItems: 'center', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 5, backgroundColor: '#EAF6EF' },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 7, paddingRight: 12, maxWidth: 240, width: '100%' },
  input: { flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 12, fontSize: 16, fontWeight: '600', color: colors.text },
  example: { gap: 8, borderTopWidth: 1, borderColor: colors.border, paddingTop: 12 },
  action: { minHeight: 40, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 7, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  success: { flexDirection: 'row', gap: 9, alignItems: 'flex-start', backgroundColor: '#EFF8F2', padding: 12, borderRadius: 8 },
});
