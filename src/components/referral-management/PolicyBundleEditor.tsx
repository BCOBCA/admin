import { useState } from 'react';
import { ArrowLeft, ArrowLeftRight, Pencil, Plus, Save, Search, Trash2 } from 'lucide-react-native';
import { PolicyActionButton } from './PolicyActionButton';
import { Text, View } from 'react-native';
import type { ReferralRank, RewardInput, TopReward } from '../../features/referral-program';
import { programMoney } from '../../features/referral-program';
import type { RewardVoucherOption } from '../programs/ReferralRankBundleEditor';
import { policyRewards } from '../../features/referral-policy-editor';
import { colors } from '../../theme';
import { ProgramField, p } from '../programs/ProgramUi';
import { StoreDialog } from '../stores/StoreControls';
import { RewardVoucherPicker } from './RewardVoucherPicker';
import { InlineRewardEditor } from './InlineRewardEditor';

export function PolicyBundleEditor({ row,onChange,onClose,onRemove }: { row: TopReward | ReferralRank; onChange: (row: TopReward | ReferralRank) => void; onClose: () => void; onRemove?: () => void }) {
  const [draft,setDraft] = useState(() => structuredClone(row)),[picker,setPicker] = useState<{ index: number; create: boolean } | null>(null),[error,setError] = useState('');
  const rewards = policyRewards(draft);
  const update = (changes: Partial<TopReward & ReferralRank>) => setDraft(old => ({ ...old,...changes } as TopReward | ReferralRank));
  const setRewards = (list: RewardInput[]) => update({ rewards: list,reward: 'fromPosition' in draft ? list[0] ?? { voucherId: '',quantity: 1,validDays: 30,minSuccessfulReferrals: draft.minSuccessfulReferrals } : null } as Partial<TopReward & ReferralRank>);
  const changeReward = (index: number,changes: Partial<RewardInput>) => setRewards(rewards.map((reward,i) => i === index ? { ...reward,...changes } : reward));
  const select = (voucher: RewardVoucherOption) => {
    if (!picker) return;
    const value = { voucherId: voucher.id,isInline: false,definitionId: null,name: voucher.name,value: voucher.value,minOrderAmount: voucher.minOrderAmount,discountType: voucher.discountType,discountValue: voucher.discountValue,maxDiscount: voucher.maxDiscount,minLevel: voucher.minLevel };
    if (picker.index < rewards.length) changeReward(picker.index,value);
    else setRewards([...rewards,{ ...value,quantity: 1,validDays: 'fromPosition' in draft ? 30 : 180,minSuccessfulReferrals: draft.minSuccessfulReferrals }]);
    setPicker(null);
  };
  const save = () => {
    if (!draft.name.trim() || !Number.isInteger(draft.minSuccessfulReferrals) || draft.minSuccessfulReferrals < 1) { setError('Nhập tên và ít nhất 1 lượt hợp lệ.'); return; }
    if ('fromPosition' in draft && (!Number.isInteger(draft.fromPosition) || !Number.isInteger(draft.toPosition) || draft.fromPosition < 1 || draft.toPosition > 50 || draft.fromPosition > draft.toPosition)) { setError('Vị trí Top phải nằm trong 1–50, từ vị trí nhỏ đến lớn.'); return; }
    if (!rewards.length || rewards.some(reward => !reward.isInline && !reward.voucherId || !Number.isInteger(reward.quantity) || reward.quantity < 1 || !Number.isInteger(reward.validDays) || reward.validDays < 1)) { setError('Nhập ít nhất một phần thưởng với số lượng và hạn dùng lớn hơn 0.'); return; }
    onChange(draft); onClose();
  };
  // Replace the dialog while selecting; keep local edits until explicitly saved.
  if (picker?.create) return <InlineRewardEditor initial={rewards[picker.index]} minimumReferrals={draft.minSuccessfulReferrals} defaultDays={'fromPosition' in draft ? 30 : 180} onSave={reward => { if (picker.index < rewards.length) setRewards(rewards.map((item,index) => index === picker.index ? reward : item)); else setRewards([...rewards,reward]); setPicker(null); }} onClose={() => setPicker(null)} />;
  if (picker) return <RewardVoucherPicker onSelect={select} onClose={() => setPicker(null)} onCreate={() => setPicker({ ...picker,create: true })} />;
  return <StoreDialog visible title={'fromPosition' in draft ? `Phần thưởng Top ${draft.fromPosition}${draft.toPosition !== draft.fromPosition ? `–${draft.toPosition}` : ''}` : `Phần thưởng hạng ${draft.name}`} maxWidth={780} onClose={onClose}><View style={{ gap: 12 }}>
    <View style={p.row}><ProgramField label="Tên mốc thưởng" value={draft.name} onChange={name => update({ name })} /><ProgramField numeric label="Lượt hợp lệ tối thiểu" value={String(draft.minSuccessfulReferrals)} onChange={text => { const minimum = Number(text); update({ minSuccessfulReferrals: minimum,rewards: rewards.map(reward => ({ ...reward,minSuccessfulReferrals: minimum })) }); }} /></View>
    {'fromPosition' in draft && <View style={p.row}><ProgramField numeric label="Từ Top" value={String(draft.fromPosition)} onChange={text => update({ fromPosition: Number(text) })} /><ProgramField numeric label="Đến Top" value={String(draft.toPosition)} onChange={text => update({ toPosition: Number(text) })} /></View>}
    <Text style={[p.heading,{ fontSize: 14 }]}>Phần thưởng người nhận được</Text><Text style={p.muted}>Đây mới là cấu hình. Chưa tạo voucher; Admin phải duyệt trao thưởng để hệ thống cấp mã cho người nhận.</Text>
    {rewards.map((reward,index) => <View key={index} style={{ borderWidth: 1,borderColor: colors.border,borderRadius: 8,padding: 12,gap: 12 }}><View style={[p.row,{ justifyContent: 'space-between' }]}><View style={{ flex: 1,minWidth: 150,gap: 4 }}><Text style={p.label}>{reward.name || 'Voucher đã chọn'}</Text><Text style={p.muted}>{reward.value === undefined ? 'Theo mẫu' : programMoney(reward.value)} · Đơn từ {programMoney(reward.minOrderAmount ?? 0)}</Text></View><View style={[p.row,{ gap: 8,flexWrap: 'nowrap' }]}><PolicyActionButton icon={reward.isInline ? Pencil : ArrowLeftRight} title={reward.isInline ? "Sửa thông tin voucher" : "Đổi voucher"} onPress={() => setPicker({ index,create: !!reward.isInline })} /><PolicyActionButton icon={Trash2} danger title={`Bỏ voucher ${index+1}`} onPress={() => setRewards(rewards.filter((_,i) => i !== index))} /></View></View><View style={p.row}><ProgramField numeric label={`Số lượng · voucher ${index+1}`} value={String(reward.quantity)} onChange={text => changeReward(index,{ quantity: Number(text) })} /><ProgramField numeric label={`Hạn dùng (ngày) · voucher ${index+1}`} value={String(reward.validDays)} onChange={text => changeReward(index,{ validDays: Number(text) })} /></View></View>)}
    {!rewards.length && <Text style={p.muted}>Chưa có phần thưởng. Nhập thông tin cho mốc này hoặc tham khảo voucher có sẵn.</Text>}
    <View style={p.row}><PolicyActionButton icon={Plus} primary label="Thêm phần thưởng" title="Nhập phần thưởng" onPress={() => setPicker({ index: rewards.length,create: true })} /><PolicyActionButton icon={Search} title="Tìm voucher có sẵn" onPress={() => setPicker({ index: rewards.length,create: false })} /></View>
    {!!error && <Text role="alert" style={p.error}>{error}</Text>}
    <View style={[p.row,{ justifyContent: 'space-between',borderTopWidth: 1,borderColor: colors.border,paddingTop: 14 }]}><View style={p.row}><PolicyActionButton icon={ArrowLeft} title="Hủy thay đổi" onPress={onClose} />{onRemove && <PolicyActionButton icon={Trash2} danger title="Xóa mốc Top" onPress={onRemove} />}</View><PolicyActionButton icon={Save} primary label="Lưu mốc" title="Lưu mốc thưởng" onPress={save} /></View>
  </View></StoreDialog>;
}
