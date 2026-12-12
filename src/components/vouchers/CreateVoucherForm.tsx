import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { newVoucherDraft, validatePlatformVoucher, type PlatformVoucherDraft } from '../../features/vouchers';
import { api } from '../../services/api';
import { colors } from '../../theme';
import { StoreDialog, StoreSelect, ui } from '../stores/StoreControls';
import { estimateVoucherBudget } from '../../features/platform-wallet';
import { money } from '../../features/dashboard';

export function CreateVoucherForm({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [draft, setDraft] = useState(newVoucherDraft);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const budget = estimateVoucherBudget(draft.discountType, draft.discountValue, draft.maxDiscount, draft.usageLimit);
  const field = (key: keyof PlatformVoucherDraft, label: string, placeholder = '', numeric = false) => <View style={[s.field, (numeric || key === 'startsAt' || key === 'expiresAt') && s.rowField]}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} value={draft[key]} onChangeText={value => setDraft(old => ({ ...old, [key]: value }))} editable={!saving} keyboardType={numeric ? 'numeric' : 'default'} placeholder={placeholder} placeholderTextColor="#AA9DB3" maxLength={key === 'description' ? 10000 : key === 'code' ? 50 : 30} style={s.input} /></View>;
  const save = async () => {
    if (saving) return;
    const result = validatePlatformVoucher(draft); setError(result.error); if (result.error) return;
    setSaving(true);
    try { await api.request('/admin/vouchers', 'POST', result.input); onCreated(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tạo được voucher. Vui lòng thử lại.'); }
    finally { setSaving(false); }
  };
  return <StoreDialog visible title="Tạo voucher sàn" onClose={() => { if (!saving) onClose(); }}>
    <View style={s.form}><Text style={ui.muted}>Voucher do Sàn BCA phát hành, áp dụng toàn sàn theo điều kiện bên dưới.</Text>
      {field('code','Mã voucher','Ví dụ: BCA20K')}
      {field('description','Tên chương trình / mô tả','Ví dụ: Ưu đãi cuối năm')}
      <View style={s.field}><Text style={s.label}>Loại giảm giá</Text><StoreSelect label="" value={draft.discountType} options={[{ key: 'FIXED', label: 'Giảm số tiền' }, { key: 'PERCENT', label: 'Giảm phần trăm' }, { key: 'SHIPPING', label: 'Giảm phí vận chuyển' }]} onChange={discountType => { if (!saving) setDraft(old => ({ ...old, discountType: discountType as PlatformVoucherDraft['discountType'], maxDiscount: '' })); }} /></View>
      <View style={s.row}>{field('discountValue',draft.discountType === 'PERCENT' ? 'Giá trị giảm (%)' : 'Giá trị giảm (đ)','',true)}{draft.discountType !== 'FIXED' && field('maxDiscount','Giảm tối đa (đ)','Không giới hạn',true)}</View>
      <View style={s.row}>{field('minOrderAmount','Đơn tối thiểu (đ)','0',true)}{field('usageLimit','Tổng lượt sử dụng','Không giới hạn',true)}{field('perUserLimit','Lượt mỗi người','1',true)}</View>
      <View style={s.row}>{field('startsAt','Bắt đầu (giờ Việt Nam)','DD/MM/YYYY HH:mm')}{field('expiresAt','Kết thúc (giờ Việt Nam)','DD/MM/YYYY HH:mm')}</View>
      <Text style={ui.muted}>Nhập thời gian theo DD/MM/YYYY HH:mm. Voucher sàn cần số lượt hữu hạn để bảo đảm ngân sách.</Text>
      <View style={{ padding: 13, borderRadius: 7, backgroundColor: colors.primarySoft, gap: 6 }}><Text style={[s.label, { color: colors.primary, fontWeight: '700' }]}>Ngân sách ước tính: {budget === null ? 'Chưa đủ thông tin' : money(budget)}</Text><Text style={ui.muted}>Giá trị giảm tối đa × số lượt. Khi xác nhận phát hành, hệ thống giữ khoản này từ ví sàn; chưa ghi chi thực tế. Nếu không đủ tiền, voucher sẽ không được phát hành.</Text></View>
      {!!error && <Text role="alert" style={ui.error}>{error}</Text>}
      <View style={s.footer}><Pressable accessibilityRole="button" disabled={saving} onPress={onClose} style={ui.secondary}><Text style={ui.bodyText}>Hủy</Text></Pressable><Pressable accessibilityRole="button" disabled={saving || budget === null} onPress={() => void save()} style={[ui.primary,{ backgroundColor: colors.primary, opacity: budget === null ? .5 : 1 }]}>{saving && <ActivityIndicator size="small" color="#FFF" />}<Text style={ui.primaryText}>{saving ? 'Đang phát hành…' : 'Xác nhận phát hành'}</Text></Pressable></View>
    </View>
  </StoreDialog>;
}
const s = StyleSheet.create({ form: { gap: 15 }, field: { gap: 7, minWidth: 0 }, rowField: { flexGrow: 1, flexBasis: 130 }, label: { fontSize: 11, color: '#64566F', fontWeight: '500' }, input: { minHeight: 38, paddingHorizontal: 11, borderWidth: 1, borderColor: '#E8E0ED', borderRadius: 7, fontSize: 12, color: colors.text }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, paddingTop: 4 } });
