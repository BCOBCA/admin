import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Award, Check, CheckCircle2, Clock3, Eye, FileText, Flag, Link2, Trophy, Users, XCircle } from 'lucide-react-native';
import { colors } from '../../theme';
import { vietnamMonth } from '../../features/affiliate-management';
import { chartMaximum, referralDate, type ReferralOverview } from '../../features/referral-management';
import { StoreSelect } from '../stores/StoreControls';
import { ManagementBadge, m } from './ManagementUi';

export function ReferralManagementOverview({ data, year, onYear, onPolicies }: { data?: ReferralOverview; year: number; onYear: (year: number) => void; onPolicies: () => void }) {
  const { width } = useWindowDimensions(); const [measured, setMeasured] = useState(0); const wide = measured ? measured >= 870 : width >= 1150;
  const [series, setSeries] = useState('both'); const [hover, setHover] = useState<number | null>(null);
  const icons = [Users, Link2, Check, Clock3]; const accents = [colors.primary, colors.primary, '#16A348', '#E59915'];
  const labels = ['Người tham gia', 'Tổng lượt giới thiệu', 'Lượt hợp lệ', 'Chưa đủ điều kiện'];
  const keys = ['participants', 'total', 'qualified', 'pending'];
  const maximum = chartMaximum(data?.months ?? []); const active = data?.activeMonthly ?? data?.activeAnnual;
  const next = data?.scheduled ?? []; const years = Array.from({ length: 11 }, (_, i) => Number(vietnamMonth().slice(0, 4)) - i);
  return <View onLayout={event => setMeasured(event.nativeEvent.layout.width)} style={{ gap: 16 }}>
    <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'stretch', gap: 16 }}>
      <View style={{ flex: wide ? 2.1 : undefined, minWidth: 0, gap: 16 }}>
        <View style={{ flexDirection: 'row', flexWrap: wide ? 'nowrap' : 'wrap', gap: 10 }}>{keys.map((key, index) => {
          const metric = data?.metrics.find(item => item.key === key); const Icon = icons[index]; const change = metric?.changePercent;
          return <View key={key} style={[m.panel, { flex: wide ? 1 : undefined, width: wide ? undefined : '48%', padding: 12, gap: 8 }]}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}><View style={[s.metricIcon, { backgroundColor: index === 2 ? '#EFF9EA' : index === 3 ? '#FFF6E8' : colors.primarySoft }]}><Icon size={18} color={accents[index]} /></View><View style={{ flex: 1, gap: 4 }}><Text style={s.metricLabel}>{labels[index]}</Text><Text style={s.value}>{metric ? metric.value.toLocaleString('vi-VN') : '—'}</Text></View></View>
            <Text style={[m.small, { color: change == null ? colors.muted : change >= 0 ? '#248E42' : '#D33035', fontSize: 10 }]}>{change == null ? 'Chưa có dữ liệu so sánh' : `${change >= 0 ? '▲ +' : '▼ '}${change.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}% so với năm trước`}</Text>
          </View>;
        })}</View>
        <View style={m.panel}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}><Text style={m.heading}>Biểu đồ lượt giới thiệu</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, minWidth: 0, width: wide ? undefined : '100%' }}><StoreSelect layout="year" label="Năm thống kê" value={String(year)} options={years.map(value => ({ key: String(value), label: `Năm ${value}` }))} onChange={value => { onYear(Number(value)); setHover(null); }} /><StoreSelect label="Dữ liệu biểu đồ" value={series} options={[{ key: 'both', label: 'Tổng lượt & Hợp lệ' }, { key: 'total', label: 'Tổng lượt giới thiệu' }, { key: 'qualified', label: 'Lượt hợp lệ' }]} onChange={setSeries} /></View></View>
          <Text style={m.small}>{data?.scopeLabel ?? `Năm ${year}`}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ width: 33, height: 190, justifyContent: 'space-between' }}>{[4, 3, 2, 1, 0].map(part => <Text key={part} style={[m.small, { textAlign: 'right', fontSize: 10 }]}>{Math.round(maximum * part / 4).toLocaleString('vi-VN')}</Text>)}</View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>{[0, 25, 50, 75, 100].map(top => <View key={top} style={{ position: 'absolute', top: top * 190 / 100, width: '100%', borderTopWidth: 1, borderTopColor: '#ECECF1' }} />)}</View>
              <View style={{ flexDirection: 'row', gap: 4 }}>{Array.from({ length: 12 }, (_, index) => {
                const month = data?.months[index]; const total = month?.total ?? 0; const qualified = month?.qualified ?? 0;
                return <Pressable key={index} accessibilityRole="button" accessibilityLabel={`Tháng ${index + 1}: ${total} tổng lượt, ${qualified} lượt hợp lệ`} onHoverIn={() => setHover(index)} onHoverOut={() => setHover(null)} onFocus={() => setHover(index)} onBlur={() => setHover(null)} onPress={() => setHover(hover === index ? null : index)} style={{ flex: 1, minWidth: 0, gap: 8 }}>
                  <View style={{ height: 190, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3 }}>{series !== 'qualified' && <View style={{ width: series === 'both' ? '36%' : '55%', height: total / maximum * 190, backgroundColor: colors.primary, borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />}{series !== 'total' && <View style={{ width: series === 'both' ? '36%' : '55%', height: qualified / maximum * 190, backgroundColor: '#F5C1BD', borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />}</View><Text style={[m.small, { textAlign: 'center', fontSize: 10 }]}>T{index + 1}</Text>
                </Pressable>;
              })}</View>
              {hover != null && data && <View pointerEvents="none" style={s.tooltip}><Text style={m.strong}>Tháng {hover + 1}/{year}</Text><Text style={m.small}>Tổng lượt: {data.months[hover].total.toLocaleString('vi-VN')}</Text><Text style={m.small}>Hợp lệ: {data.months[hover].qualified.toLocaleString('vi-VN')}</Text></View>}
            </View>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20 }}>{[{ color: colors.primary, label: 'Tổng lượt giới thiệu' }, { color: '#F5C1BD', label: 'Lượt giới thiệu hợp lệ' }].map(item => <View key={item.label} style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}><View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: item.color }} /><Text style={[m.small, { fontSize: 10 }]}>{item.label}</Text></View>)}</View>
        </View>
      </View>
      <View style={[m.panel, { flex: wide ? 1 : undefined, minWidth: 0 }]}>
        <View style={s.between}><Text style={m.heading}>Chính sách đang áp dụng</Text><ManagementBadge status={active ? 'ACTIVE' : 'DRAFT'} /></View>
        <View style={s.policyName}><FileText color={colors.primary} size={24} /><View style={{ flex: 1, gap: 4 }}><Text style={m.strong}>{active ? `${active.name} · V${active.version}` : 'Chưa thiết lập chính sách'}</Text><Text style={m.small}>{active ? `Hiệu lực từ: ${referralDate(active.effectiveFrom)}` : 'Thiết lập tại tab Chính sách thưởng'}</Text></View><Award size={30} color="#EAA12B" /></View>
        {[
          { Icon: Trophy, title: 'Thưởng hàng tháng', text: data?.activeMonthly ? `Top 50 · Chính sách V${data.activeMonthly.version}` : 'Chưa thiết lập' },
          { Icon: Award, title: 'Thưởng cuối năm', text: data?.activeAnnual ? `V${data.activeAnnual.version} · ${data.activeAnnual.configuration.ranks.map(rank => rank.name).join(' · ')}` : 'Chưa thiết lập' },
          { Icon: Flag, title: 'Tổng kết tháng tới', text: data?.nextMonthlyClose ? referralDate(data.nextMonthlyClose) : '—' },
          { Icon: Flag, title: 'Tổng kết năm tới', text: data?.nextAnnualClose ? referralDate(data.nextAnnualClose) : '—' },
        ].map(({ Icon, title, text }) => <View key={title} style={s.policyRow}><Icon size={16} color={title.startsWith('Tổng kết') ? colors.muted : '#E9A026'} /><Text style={[m.strong, { flex: .85, fontSize: 11 }]}>{title}</Text><Text style={[m.small, { flex: 1, fontSize: 10 }]}>{text}</Text></View>)}
        {!!next.length && <View style={{ gap: 5 }}><Text style={m.strong}>Chính sách chờ áp dụng</Text>{next.map(policy => <Text key={policy.id} style={m.small}>{policy.name} · V{policy.version} · {referralDate(policy.effectiveFrom)}</Text>)}</View>}
        <Pressable accessibilityRole="button" onPress={onPolicies} style={s.policyButton}><Eye size={16} color={colors.primary} /><Text style={m.link}>Xem chi tiết chính sách</Text></Pressable>
      </View>
    </View>
    <View style={m.panel}><Text style={m.heading}>Hoạt động gần đây</Text>{!data?.activities.length && <Text style={m.small}>Chưa có hoạt động quản trị hoặc vận hành trong kỳ.</Text>}{data?.activities.map(activity => {
      const failed = activity.type.includes('FAIL'); const Icon = failed ? XCircle : activity.type.includes('CLOSE') ? Trophy : activity.type.includes('POLICY') ? FileText : CheckCircle2;
      return <View key={activity.id} style={s.activity}><View style={[s.metricIcon, { width: 30, height: 30, backgroundColor: failed ? colors.primarySoft : '#EFF8EF' }]}><Icon size={16} color={failed ? colors.primary : '#20A13E'} /></View><View style={{ flex: 1, gap: 2 }}><Text style={m.strong}>{activity.title}</Text><Text style={m.small}>{activity.description}</Text></View><Text style={m.small}>{referralDate(activity.createdAt)}</Text></View>;
    })}</View>
  </View>;
}
const s = StyleSheet.create({
  metricIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  metricLabel: { fontSize: 10, lineHeight: 15, color: colors.text, fontWeight: '500' },
  value: { color: colors.text, fontSize: 23, lineHeight: 28, fontWeight: '700' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  policyName: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 7, backgroundColor: '#FFF4F3' },
  policyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 8 },
  policyButton: { marginTop: 'auto', minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderColor: colors.primary, borderRadius: 6, paddingHorizontal: 8 },
  activity: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  tooltip: { position: 'absolute', top: 12, right: 8, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: 10, gap: 4, boxShadow: '0 3px 12px #22222214' },
});
