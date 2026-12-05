import { ScrollView, Text, View } from 'react-native';
import type { ReferralConfiguration } from '../../features/referral-program';
import { programMoney, referralBundleSummary } from '../../features/referral-program';
import { policyBudget, policyRewards, type PolicyKind } from '../../features/referral-policy-editor';
import { ProgramButton, p } from '../programs/ProgramUi';
import { colors } from '../../theme';
import { referralRewardDisplay } from '../../features/referral-reward-display';

export function PolicyRewardTable({ configuration,kind,onEdit }: { configuration: ReferralConfiguration; kind: PolicyKind; onEdit?: (index: number) => void }) {
  const monthly = kind === 'MONTHLY_TOP';
  const rows = monthly ? configuration.topRewards : configuration.ranks;
  const budget = policyBudget(configuration,kind);
  const widths = [1.2,2.7,.8,1.15,...(monthly ? [1.1] : []),...(onEdit ? [.85] : [])];
  return <View style={{ gap: 8,minWidth: 0 }}><ScrollView horizontal showsHorizontalScrollIndicator style={{ maxWidth: '100%' }} contentContainerStyle={{ flexGrow: 1 }}><View role="table" accessibilityLabel={monthly ? 'Phần thưởng Top tháng' : 'Phần thưởng Rank năm'} style={{ minWidth: monthly ? 880 : 760, flex: 1,borderWidth: 1,borderColor: colors.border,borderRadius: 6,overflow: 'hidden' }}>
    <View role="row" style={[p.row,{ backgroundColor: colors.primary,padding: 8,gap: 8,flexWrap: 'nowrap',alignItems: 'stretch' }]}>{[monthly ? 'Nhóm Top' : 'Hạng', 'Phần thưởng mỗi người', 'Số voucher', 'Giá trị / người', ...(monthly ? ['Ngân sách nhóm'] : []),...(onEdit ? ['Thao tác'] : [])].map((label,i) => <Text role="columnheader" key={label} style={[p.label,{ fontSize: 11,lineHeight: 16,flex: widths[i], minWidth: 0,color: '#FFFFFF' }]}>{label}</Text>)}</View>
    {rows.map((row,index) => {
      const rewards = policyRewards(row); const summary = referralBundleSummary(rewards);
      const count = 'fromPosition' in row ? row.toPosition-row.fromPosition+1 : 1;
      return <View role="row" key={index} style={[p.row,{ padding: 8,gap: 8,borderBottomWidth: 1,borderBottomColor: colors.border,alignItems: 'flex-start',flexWrap: 'nowrap',backgroundColor: index % 2 ? colors.surface : '#FFF8F7' }]}>
        <View role="cell" style={{ flex: widths[0],minWidth: 0,gap: 3 }}><Text style={[p.label,'color' in row && { color: row.color }]}>{'fromPosition' in row ? row.fromPosition === row.toPosition ? `Top ${row.fromPosition}` : `Top ${row.fromPosition}–${row.toPosition}` : row.name}</Text>{monthly && !/^Top\s*\d+(?:\s*[–-]\s*\d+)?$/i.test(row.name) && <Text style={[p.muted,{ fontSize: 11,lineHeight: 16 }]}>{row.name}</Text>}<Text style={[p.muted,{ fontSize: 11,lineHeight: 16 }]}>Từ {row.minSuccessfulReferrals} lượt{monthly ? '/tháng' : '/năm'} · Tối đa {count} người</Text></View>
        <View role="cell" style={{ flex: widths[1],minWidth: 0,gap: 6 }}>{rewards.length ? rewards.map((reward,i) => { const display = referralRewardDisplay(reward); return <View key={i} style={{ gap: 2 }}><Text style={[p.label,{ lineHeight: 18 }]}>{display.title}</Text><Text style={[p.muted,{ fontSize: 11,lineHeight: 16 }]}>{display.discount} · {display.terms}</Text></View>; }) : <Text style={p.muted}>Chưa cấu hình phần thưởng</Text>}</View>
        <Text role="cell" style={[p.label,{ flex: widths[2],minWidth: 0 }]}>{summary.quantity}</Text>
        <Text role="cell" style={[p.label,{ flex: widths[3],minWidth: 0 }]}>{summary.totalValue === null ? 'Chưa xác định' : programMoney(summary.totalValue)}</Text>
        {monthly && <Text role="cell" style={[p.muted,{ flex: widths[4],minWidth: 0 }]}>{summary.totalValue === null ? 'Chưa xác định' : programMoney(summary.totalValue*count)}</Text>}
        {onEdit && <View role="cell" style={{ flex: widths.at(-1),minWidth: 0 }}><ProgramButton secondary title="Chỉnh sửa" onPress={() => onEdit(index)} /></View>}
      </View>;
    })}
    {!rows.length && <Text style={[p.muted,{ padding: 16 }]}>Chưa cấu hình phần thưởng.</Text>}
  </View></ScrollView><View style={[p.row,{ justifyContent: 'space-between',backgroundColor: colors.background,padding: 8,borderRadius: 6 }]}><Text style={p.label}>Tổng ngân sách tối đa</Text><Text style={p.label}>{budget === null ? 'Chưa đủ thông tin mệnh giá' : programMoney(budget)}</Text></View></View>;
}
