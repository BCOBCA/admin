import { useState } from 'react';
import { ArrowLeft, Save } from 'lucide-react-native';
import { PolicyActionButton } from './PolicyActionButton';
import { Text, View } from 'react-native';
import { inlineReward, type InlineRewardForm } from '../../features/referral-inline-reward';
import type { RewardInput } from '../../features/referral-program';
import { ProgramField, p } from '../programs/ProgramUi';
import { StoreDialog, StoreSelect } from '../stores/StoreControls';

export function InlineRewardEditor({ initial, minimumReferrals, defaultDays, onSave, onClose }: { initial?: RewardInput; minimumReferrals: number; defaultDays: number; onSave: (reward: RewardInput) => void; onClose: () => void }) {
  const [form,setForm] = useState<InlineRewardForm>(() => ({ name: initial?.name ?? '',discountType: initial?.discountType ?? 'FIXED',amount: String(initial?.discountValue ?? initial?.value ?? ''),maximum: String(initial?.maxDiscount ?? ''),minimum: String(initial?.minOrderAmount ?? 0),quantity: String(initial?.quantity ?? 1),days: String(initial?.validDays ?? defaultDays),minLevel: String(initial?.minLevel ?? 1) }));
  const [error,setError] = useState('');
  const field = (key: keyof InlineRewardForm) => (value: string) => setForm(old => ({ ...old,[key]: value }));
  const save = () => { try { onSave(inlineReward(form,minimumReferrals)); } catch (failure) { setError(failure instanceof Error ? failure.message : 'Kiểm tra thông tin phần thưởng.'); } };
  return <StoreDialog visible title={initial ? "Sửa thông tin voucher" : "Nhập phần thưởng"} maxWidth={720} onClose={onClose}><View style={{ gap: 12 }}>
    <Text style={p.muted}>Chỉ lưu thông tin trong chính sách, chưa tạo voucher trong kho. Mã voucher hoạt động được cấp riêng khi trao thưởng. Phần thưởng nhập tại đây áp dụng toàn sàn khi đáp ứng điều kiện dưới đây.</Text>
    <View style={p.row}><ProgramField label="Tên phần thưởng" value={form.name} onChange={field('name')} /></View>
    <StoreSelect label="Loại giảm" value={form.discountType} options={[{ key: 'FIXED',label: 'Giảm số tiền cố định' },{ key: 'PERCENT',label: 'Giảm phần trăm' },{ key: 'SHIPPING',label: 'Giảm phí vận chuyển' }]} onChange={value => setForm(old => ({ ...old,discountType: value as InlineRewardForm['discountType'] }))} />
    <View style={p.row}><ProgramField numeric label={form.discountType === 'PERCENT' ? 'Tỷ lệ giảm (%)' : 'Mệnh giá (đ)'} value={form.amount} onChange={field('amount')} />{form.discountType === 'PERCENT' && <ProgramField numeric label="Giảm tối đa (đ)" value={form.maximum} onChange={field('maximum')} />}<ProgramField numeric label="Đơn tối thiểu (đ)" value={form.minimum} onChange={field('minimum')} /></View>
    <View style={p.row}><ProgramField numeric label="Số voucher mỗi người nhận" value={form.quantity} onChange={field('quantity')} /><ProgramField numeric label="Hạn dùng từ ngày cấp (ngày)" value={form.days} onChange={field('days')} /><ProgramField numeric label="Cấp thành viên tối thiểu" value={form.minLevel} onChange={field('minLevel')} /></View>
    {!!error && <Text role="alert" style={p.error}>{error}</Text>}<View style={[p.row,{ justifyContent: 'flex-end' }]}><PolicyActionButton icon={ArrowLeft} title="Quay lại mốc thưởng" onPress={onClose} /><PolicyActionButton icon={Save} primary label="Lưu thông tin" title="Ghi phần thưởng" onPress={save} /></View>
  </View></StoreDialog>;
}
