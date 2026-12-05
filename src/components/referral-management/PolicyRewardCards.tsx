import { Pressable, Text, View } from 'react-native';
import { ChevronRight, Gift } from 'lucide-react-native';
import { colors } from '../../theme';
import { programMoney, referralBundleSummary, type ReferralConfiguration } from '../../features/referral-program';
import { policyBudget, policyRewards, type PolicyKind } from '../../features/referral-policy-editor';
import { p } from '../programs/ProgramUi';

export function PolicyRewardCards({ configuration, kind, onEdit }: { configuration: ReferralConfiguration; kind: PolicyKind; onEdit: (index: number) => void }) {
  const rows = kind === 'MONTHLY_TOP' ? configuration.topRewards : configuration.ranks;
  const budget = policyBudget(configuration,kind);
  return <View style={{ gap: 8 }}><View style={[p.row,{ alignItems: 'stretch' }]}>{rows.map((row,index) => {
    const rewards = policyRewards(row); const summary = referralBundleSummary(rewards);
    const title = 'fromPosition' in row ? `Top ${row.fromPosition}${row.toPosition !== row.fromPosition ? `–${row.toPosition}` : ''}` : row.name;
    return <Pressable key={index} accessibilityRole="button" accessibilityLabel={`Chỉnh phần thưởng ${title}`} onPress={() => onEdit(index)} style={{ flexGrow: 1,flexShrink: 1,flexBasis: 340,minWidth: 0,maxWidth: '100%',gap: 8,padding: 12,borderWidth: 1,borderColor: colors.border,borderRadius: 8,backgroundColor: colors.surface }}>
      <View style={[p.row,{ justifyContent: 'space-between' }]}><View style={{ flex: 1,gap: 4 }}><Text style={[p.heading,{ fontSize: 14,lineHeight: 20 }]}>{title}</Text><Text style={p.muted}>Từ {row.minSuccessfulReferrals} lượt hợp lệ{'fromPosition' in row ? ` · ${row.toPosition-row.fromPosition+1} người` : '/năm'}</Text></View><ChevronRight size={18} color={colors.primary} /></View>
      {rewards.length ? rewards.map((reward,i) => <View key={i} style={[p.row,{ gap: 8,alignItems: 'flex-start',flexWrap: 'nowrap' }]}><Gift size={16} color={colors.primary} /><View style={{ flex: 1,gap: 3 }}><Text style={p.label}>{reward.quantity} × {reward.name || (reward.value === undefined ? 'Voucher đã cấu hình' : programMoney(reward.value))}</Text><Text style={p.muted}>{reward.validDays} ngày · Đơn từ {programMoney(reward.minOrderAmount ?? 0)}</Text></View></View>) : <Text style={[p.muted,{ color: colors.primary }]}>Chưa có voucher · Nhấn để thêm</Text>}
      <View style={[p.row,{ justifyContent: 'space-between',paddingTop: 8,borderTopWidth: 1,borderColor: colors.border }]}><Text style={p.muted}>{summary.quantity} voucher / người</Text><Text style={p.label}>{summary.totalValue === null ? 'Theo mẫu voucher' : programMoney(summary.totalValue)}</Text></View>
    </Pressable>;
  })}</View>{!rows.length && <Text style={p.muted}>Thêm mốc Top đầu tiên hoặc quay lại dùng bộ thưởng tạo sẵn.</Text>}<View style={[p.row,{ justifyContent: 'space-between',backgroundColor: colors.background,padding: 8,borderRadius: 6 }]}><Text style={p.label}>Ngân sách tối đa</Text><Text style={p.label}>{budget === null ? 'Chưa đủ thông tin' : programMoney(budget)}</Text></View></View>;
}
