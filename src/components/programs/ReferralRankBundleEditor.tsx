import { Text, View } from 'react-native';
import { StoreSelect } from '../stores/StoreControls';
import { ProgramButton, ProgramField, ProgramPanel, p } from './ProgramUi';
import { programMoney, referralBundleSummary, type ReferralRank, type RewardInput } from '../../features/referral-program';

export type RewardVoucherOption = { id: string; code: string; name: string; value: number; minOrderAmount: number; description?: string; discountType?: 'FIXED' | 'PERCENT' | 'SHIPPING'; discountValue?: number; maxDiscount?: number | null; minLevel?: number; isPrivate?: boolean; updatedAt?: string; targets?: { brandId?: string | null; categoryId?: string | null; productId?: string | null }[] };
export function ReferralBundlePreview({ rank }: { rank: ReferralRank }) {
  const rewards = rank.rewards?.length ? rank.rewards : rank.reward ? [rank.reward] : [];
  const summary = referralBundleSummary(rewards);
  return <View style={{ gap: 8,padding: 14,borderWidth: 1,borderColor: '#E8E8ED',borderRadius: 8 }}>
    <Text style={p.heading}>{rank.name} · từ {rank.minSuccessfulReferrals} lượt hợp lệ/năm</Text>
    <Text style={p.label}>{summary.quantity} voucher · {summary.totalValue === null ? 'Chưa có thông tin mệnh giá' : programMoney(summary.totalValue)}</Text>
    {rewards.map((reward,index) => <Text key={index} style={p.muted}>{reward.quantity} × {typeof reward.value === 'number' ? programMoney(reward.value) : reward.name || 'Voucher đã cấu hình'} · Đơn từ {typeof reward.minOrderAmount === 'number' ? programMoney(reward.minOrderAmount) : 'điều kiện mẫu voucher'} · Hạn {reward.validDays} ngày từ lúc cấp</Text>)}
    {!rewards.length && <Text style={p.muted}>Chưa cấu hình bộ voucher cho hạng này.</Text>}
  </View>;
}
export function ReferralRankBundleEditor({ ranks,initialRanks,vouchers,onChange }: { ranks: ReferralRank[]; initialRanks: ReferralRank[]; vouchers: RewardVoucherOption[]; onChange: (ranks: ReferralRank[]) => void }) {
  const changeRank = (index: number, changes: Partial<ReferralRank>) => onChange(ranks.map((rank,i) => i === index ? { ...rank,...changes,reward: null,rewards: (changes.rewards ?? rank.rewards ?? []).map(reward => changes.minSuccessfulReferrals === undefined ? reward : { ...reward,minSuccessfulReferrals: changes.minSuccessfulReferrals }) } : rank));
  const changeReward = (index: number,line: number,reward: RewardInput) => changeRank(index,{ rewards: (ranks[index].rewards ?? []).map((value,i) => i === line ? reward : value) });
  return <ProgramPanel title="Bộ voucher hạng cuối năm">
    <Text style={p.muted}>Tính lượt hợp lệ từ 01/01 đến hết năm. Dưới mốc đầu tiên chưa đạt hạng. Xét số lượt từ cao xuống: mỗi hạng chỉ một người, mỗi người một hạng cao nhất còn trống và phải đủ ngưỡng. Hạng không đủ điều kiện để trống; tối đa 5 người nhận quà cuối năm, không cần đăng ký.</Text>
    {ranks.map((rank,index) => <View key={rank.rank} style={p.line}>
      <View style={p.row}><ProgramField label={`Tên hạng ${rank.rank}`} value={rank.name} onChange={name => changeRank(index,{ name })} /><ProgramField numeric label="Lượt hợp lệ tối thiểu / năm" value={String(rank.minSuccessfulReferrals)} onChange={text => changeRank(index,{ minSuccessfulReferrals: Number(text) })} /><ProgramField label="Màu huy hiệu" value={rank.color} onChange={color => changeRank(index,{ color })} /><ProgramField label="Biểu tượng" value={rank.icon} onChange={icon => changeRank(index,{ icon })} /></View>
      {(rank.rewards ?? []).map((reward,line) => {
        const options = vouchers.map(voucher => ({ key: voucher.id,label: `${voucher.code} · ${programMoney(voucher.value)} · Đơn từ ${programMoney(voucher.value * 2)}` }));
        if (!options.some(option => option.key === reward.voucherId)) options.push({ key: reward.voucherId,label: reward.name || 'Mẫu voucher đã cấu hình' });
        return <View key={line} style={{ gap: 10,padding: 12,backgroundColor: '#F8F8FA',borderRadius: 8 }}>
          <StoreSelect label={`Loại voucher ${line+1}`} value={reward.voucherId} options={options} onChange={voucherId => { const template = vouchers.find(v => v.id === voucherId); if (template) changeReward(index,line,{ ...reward,voucherId,name: template.name,value: template.value,minOrderAmount: template.value * 2 }); }} />
          <View style={p.row}><ProgramField numeric label="Số voucher loại này" value={String(reward.quantity)} onChange={text => changeReward(index,line,{ ...reward,quantity: Number(text) })} /><ProgramField numeric label="Hạn sử dụng từ lúc cấp (ngày)" value={String(reward.validDays)} onChange={text => changeReward(index,line,{ ...reward,validDays: Number(text) })} /></View>
          <ProgramButton secondary title="Xóa loại voucher khỏi bộ" onPress={() => changeRank(index,{ rewards: (rank.rewards ?? []).filter((_,i) => i !== line) })} />
        </View>;
      })}
      <ProgramButton secondary title={`Thêm loại voucher vào bộ ${rank.name}`} disabled={!vouchers.length} onPress={() => { const template = vouchers[0]; const defaults = initialRanks.find(r => r.rank === rank.rank)?.rewards?.[0]; changeRank(index,{ rewards: [...rank.rewards ?? [],{ voucherId: template.id,name: template.name,value: template.value,minOrderAmount: template.value * 2,quantity: 1,validDays: defaults?.validDays ?? 0,minSuccessfulReferrals: rank.minSuccessfulReferrals }] }); }} />
      <Text style={p.label}>Xem trước bộ quà</Text><ReferralBundlePreview rank={{ ...rank,rewards: rank.rewards?.map(reward => { const template = vouchers.find(v => v.id === reward.voucherId); return template ? { ...reward,value: template.value,minOrderAmount: template.value * 2,name: template.name } : reward; }) }} />
    </View>)}
  </ProgramPanel>;
}
