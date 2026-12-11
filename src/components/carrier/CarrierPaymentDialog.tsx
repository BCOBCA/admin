import { createElement, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Check } from 'lucide-react-native';
import { StoreDialog } from '../stores/StoreControls';
import { money } from '../../features/dashboard';
import { readReceiptFile } from '../../features/user-withdrawals';
import { shippingCommandId, vietnamDateTimeInput } from '../../features/shipping-liability';
import { buildCarrierAttempt, carrierRange, closedCarrierRange, settlementRange, type CarrierAttempt, type CarrierDraft, type CarrierKind } from '../../features/carrier-reconciliation';
import { colors } from '../../theme';

export function CarrierAction({ title, onPress, disabled = false, primary = false, fullWidth = false }: { title: string; onPress: () => void; disabled?: boolean; primary?: boolean; fullWidth?: boolean }) {
  const compact = useWindowDimensions().width < 650;
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [s.action, compact && { minHeight: 44 }, fullWidth && { width: '100%' }, primary && s.primary, { opacity: disabled ? 0.55 : pressed ? 0.7 : 1 }]}><Text style={[s.actionText, primary && { color: '#FFFFFF' }]}>{title}</Text></Pressable>;
}
export function CarrierField({ label, value, onChange, disabled, numeric, multiline, half, dateType }: { label: string; value: string; onChange: (value: string) => void; disabled?: boolean; numeric?: boolean; multiline?: boolean; half?: boolean; dateType?: 'date' | 'datetime-local' }) {
  return <View style={[s.field, half && { flexGrow: 1, flexBasis: 220 }]}><Text style={s.label}>{label}</Text>{dateType && Platform.OS === 'web'
    ? createElement('input', { type: dateType, value, disabled, 'aria-label': label, max: dateType === 'date' ? vietnamDateTimeInput().slice(0, 10) : vietnamDateTimeInput(), onChange: (event: { target: HTMLInputElement }) => onChange(event.target.value), style: { width: '100%', minWidth: 0, minHeight: 44, boxSizing: 'border-box', padding: '9px 11px', border: '1px solid #E1E5EF', borderRadius: 8, color: colors.text, backgroundColor: '#FFFFFF', fontSize: 13, fontFamily: 'inherit' } })
    : <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} editable={!disabled} inputMode={numeric ? 'numeric' : 'text'} multiline={multiline} maxLength={multiline ? 1000 : 150} style={[s.input, multiline && { minHeight: 72 }]} />}</View>;
}
type Props = { kind: CarrierKind; closedMonth?: string | null; remaining?: number; pending: CarrierAttempt | null; busy: boolean; error: string; onClose: () => void; onConfirm: (attempt: CarrierAttempt) => Promise<void> };
export function CarrierPaymentDialog({ kind, closedMonth, remaining, pending, busy, error, onClose, onConfirm }: Props) {
  const cod = kind === 'cod';
  const [draft, setDraft] = useState<CarrierDraft>(() => ({ kind, ...(closedMonth ? closedCarrierRange(closedMonth) : settlementRange()), amount: '', at: vietnamDateTimeInput(), bankReference: '', note: '', verified: false }));
  const [localError, setLocalError] = useState(''), [uploading, setUploading] = useState(false), [prepared, setPrepared] = useState<CarrierAttempt | null>(pending);
  let validRange = false;
  try { carrierRange(draft.from, draft.to); validRange = true; } catch { /* Incomplete dates do not issue a request. */ }
  const locked = busy || uploading || !!pending;
  const confirmation = pending ?? prepared;
  function field<K extends keyof CarrierDraft>(key: K, value: CarrierDraft[K]) { setDraft(current => ({ ...current, [key]: value })); setLocalError(''); }
  async function upload(file: File) {
    setUploading(true); setLocalError(''); field('evidence', undefined);
    try { const proof = await readReceiptFile(file); field('evidence', { fileName: file.name, contentType: proof.contentType, content: proof.imageBase64 }); }
    catch (e) { setLocalError(e instanceof Error ? e.message : 'Chưa đọc được ảnh.'); }
    finally { setUploading(false); }
  }
  function prepare() {
    try { const candidate = buildCarrierAttempt(shippingCommandId(), draft); if (remaining !== undefined && candidate.body.amount > remaining) throw new Error('Số tiền vượt nợ kỳ đã chốt còn lại.'); setPrepared(candidate); setLocalError(''); }
    catch (e) { setLocalError(e instanceof Error ? e.message : 'Kiểm tra lại thông tin giao dịch.'); }
  }
  return <StoreDialog visible title={cod ? 'Ghi nhận COD đã nhận' : 'Ghi nhận phí ship đã trả'} maxWidth={760} onClose={() => { if (!busy && !uploading) onClose(); }} contentKey={confirmation ? 'confirm' : 'edit'}>
    <View style={{ gap: 14 }}>
      {!!(localError || error) && <Text accessibilityRole="alert" style={s.error}>{localError || error}</Text>}
      {confirmation ? <>
        <Text style={s.help}>{pending ? 'Giao dịch đang chờ xác nhận kết quả. Thử lưu lại sẽ dùng đúng thông tin trước đó để tránh ghi trùng.' : 'Đối chiếu thông tin với giao dịch ngân hàng trước khi xác nhận.'}</Text>
        <Text style={s.amount}>{money(confirmation.body.amount)}</Text>
        <Text style={s.label}>Kỳ đối soát: {String(confirmation.body.from)} – {String(confirmation.body.to)}</Text>
        <Text style={s.label}>{cod ? 'Ngày nhận tiền' : 'Ngày trả tiền'}: {new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(String(confirmation.body[cod ? 'receivedAt' : 'paidAt'])))}</Text>
        <Text selectable style={s.label}>Mã ngân hàng: {String(confirmation.body.bankReference)}</Text>
        <Text style={s.help}>{String(confirmation.body[cod ? 'note' : 'reason'])}</Text>
        {!cod && <Text style={s.help}>Chứng từ: {String((confirmation.body.evidence as { fileName: string }).fileName)}</Text>}
        <View style={s.actions}>{!pending && <CarrierAction title="Quay lại chỉnh sửa" disabled={busy} onPress={() => setPrepared(null)} />}<CarrierAction primary title={busy ? 'Đang ghi nhận…' : pending ? 'Thử lưu lại giao dịch' : 'Xác nhận ghi nhận'} disabled={busy} onPress={() => void onConfirm(confirmation)} /></View>
      </> : <>
        <Text style={s.help}>Nhập khoản {cod ? 'đã thực vào' : 'đã thực ra khỏi'} tài khoản sàn. Khoản này giảm nợ đã chốt, bao gồm nợ các kỳ trước chuyển sang. Có thể ghi nhận thanh toán từng phần.</Text>
        <Text style={s.label}>Kỳ đã chốt: {draft.from} – {draft.to}</Text>
        {remaining !== undefined && <Text style={s.label}>Nợ đã chốt còn lại: {money(remaining)}</Text>}
        <View style={s.grid}><CarrierField half label={cod ? 'Số tiền thực nhận (VNĐ)' : 'Số tiền thực trả (VNĐ)'} value={draft.amount} onChange={value => field('amount', value)} numeric disabled={locked} /><CarrierField half dateType="datetime-local" label={cod ? 'Ngày nhận tiền' : 'Ngày trả phí'} value={draft.at} onChange={value => field('at', value)} disabled={locked} /></View>
        <Text style={s.help}>Ngày giờ Việt Nam. Số tiền nhập bằng chữ số, ví dụ 1500000.</Text>
        <CarrierField label="Mã giao dịch ngân hàng" value={draft.bankReference} onChange={value => field('bankReference', value)} disabled={locked} />
        <CarrierField label="Nội dung đối soát / ghi chú" value={draft.note} onChange={value => field('note', value)} disabled={locked} multiline />
        {!cod && <View style={{ gap: 6 }}><Text style={s.label}>Ảnh chứng từ trả phí *</Text><Text style={s.help}>JPG, PNG hoặc WebP, tối đa 5 MB.</Text>{Platform.OS === 'web' ? createElement('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', disabled: locked, 'aria-label': 'Ảnh chứng từ trả phí', onChange: (event: { target: HTMLInputElement }) => { const file = event.target.files?.[0]; if (file) void upload(file); event.target.value = ''; }, style: { maxWidth: '100%', fontSize: 13 } }) : <Text style={s.help}>Tải chứng từ trên phiên bản quản trị web.</Text>}{draft.evidence && <Text style={s.help}>{draft.evidence.fileName}</Text>}</View>}
        <Pressable accessibilityRole="checkbox" accessibilityLabel="Đã kiểm tra giao dịch ngân hàng" accessibilityState={{ checked: draft.verified, disabled: locked }} aria-checked={draft.verified} disabled={locked} onPress={() => field('verified', !draft.verified)} style={s.selectRow}><View style={[s.checkbox, draft.verified && { backgroundColor: colors.primary, borderColor: colors.primary }]}>{draft.verified && <Check size={14} color="#FFF" />}</View><Text style={[s.label, { flex: 1 }]}>Tôi đã kiểm tra và xác nhận tiền {cod ? 'đã vào' : 'đã chuyển thành công từ'} tài khoản sàn.</Text></Pressable>
        <View style={s.actions}><CarrierAction title="Hủy" disabled={locked} onPress={onClose} /><CarrierAction title="Kiểm tra trước khi lưu" primary disabled={locked || !validRange || !draft.verified} onPress={prepare} /></View>
      </>}
      {busy && <ActivityIndicator color={colors.primary} />}
    </View>
  </StoreDialog>;
}
export const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, field: { gap: 6, minWidth: 0 },
  label: { color: colors.text, fontSize: 12, lineHeight: 18 }, help: { color: '#626B7C', fontSize: 12, lineHeight: 18 },
  input: { minHeight: 44, borderWidth: 1, borderColor: '#E1E5EF', borderRadius: 8, paddingHorizontal: 11, paddingVertical: 9, color: colors.text, fontSize: 13 },
  section: { color: colors.text, fontSize: 13, lineHeight: 20, fontWeight: '700' }, amount: { color: colors.primary, fontSize: 24, lineHeight: 32, fontWeight: '700', fontVariant: ['tabular-nums'] },
  error: { color: '#BA2537', backgroundColor: '#FFF1F3', padding: 10, borderRadius: 8, fontSize: 13, lineHeight: 20 },
  action: { minHeight: 34, paddingHorizontal: 12, paddingVertical: 7, alignItems: 'center', justifyContent: 'center', borderRadius: 6, borderWidth: 1, borderColor: '#E1E5ED', backgroundColor: '#F8F9FC' },
  primary: { backgroundColor: '#D82F40', borderColor: '#D82F40' }, actionText: { color: colors.text, fontSize: 12, lineHeight: 18, fontWeight: '600', textAlign: 'center' }, actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  selectRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 }, checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 1, borderColor: '#A5ADBD', alignItems: 'center', justifyContent: 'center' },
});
