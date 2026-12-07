import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Trophy } from 'lucide-react-native';
import { colors } from '../../theme';
import { managementQuery, readEntries, readProgramRanks, type ManagementEntry } from '../../features/referral-management';
import { programMoney } from '../../features/referral-program';
import { vietnamMonth } from '../../features/affiliate-management';
import { ProgramButton, ProgramField, ProgramTabs, useProgramResource } from '../programs/ProgramUi';
import { StoreSelect } from '../stores/StoreControls';
import { ManagementTable, ManagementUser, m, type ManagementColumn } from './ManagementUi';

export const periodModes = [{ key: 'MONTHLY_TOP', label: 'Hàng tháng' }, { key: 'ANNUAL_RANK', label: 'Hàng năm' }];
export function ReferralLeaderboardPanel({ onDetail }: { onDetail: (id: string, month: string, year: string) => void }) {
  const current = vietnamMonth(); const [kind, setKind] = useState('MONTHLY_TOP'); const [year, setYear] = useState(current.slice(0, 4)); const [month, setMonth] = useState(current.slice(5));
  const [search, setSearch] = useState(''); const [draftSearch, setDraftSearch] = useState(''); const [topOnly, setTopOnly] = useState('true'); const [rank, setRank] = useState(''); const [page, setPage] = useState(1); const [revision, setRevision] = useState(0);
  const monthly = kind === 'MONTHLY_TOP'; const period = monthly ? `${year}-${month}` : year;
  const data = useProgramResource(`/admin/referral-management/leaderboard?${managementQuery({ periodType: kind, month: period, search, topOnly: monthly && topOnly === 'true', rank: !monthly && rank ? Number(rank) : undefined, page, pageSize: 20 })}`, readEntries, revision);
  const ranks = useProgramResource(!monthly ? `/referrals/program?periodType=ANNUAL_RANK&month=${year}` : null, readProgramRanks, revision);
  const yearOptions = Array.from({ length: 11 }, (_, i) => String(Number(current.slice(0, 4)) - i));
  const columns: ManagementColumn<ManagementEntry>[] = [
    { key: 'position', label: 'Vị trí', flex: .55, render: row => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>{row.position != null && row.position > 0 && row.position <= 3 && <Trophy size={17} color={['#DCA116', '#8F9CAB', '#BD7E45'][row.position - 1]} />}<Text style={m.strong}>{row.position ? `#${row.position}` : '—'}</Text></View> },
    { key: 'user', label: 'Người dùng', flex: 1.6, render: row => <ManagementUser name={row.fullName || row.displayName} avatar={row.avatarUrl} code={row.accountCode} /> },
    { key: 'code', label: 'Mã giới thiệu', flex: .8, render: row => <Text selectable style={m.text}>{row.referralCode}</Text> },
    { key: 'total', label: 'Tổng lượt', flex: .65, render: row => <Text style={m.text}>{row.totalReferrals.toLocaleString('vi-VN')}</Text> },
    { key: 'qualified', label: 'Lượt hợp lệ', flex: .65, render: row => <Text style={[m.strong, { color: '#258340' }]}>{row.successfulReferrals.toLocaleString('vi-VN')}</Text> },
    ...(monthly ? [{ key: 'pending', label: 'Chưa đủ điều kiện', flex: .75, render: (row: ManagementEntry) => <Text style={m.text}>{row.pendingReferrals.toLocaleString('vi-VN')}</Text> }] : [
      { key: 'rank', label: 'Rank hiện tại', flex: .85, render: (row: ManagementEntry) => <Text style={[m.strong, { color: row.rankColor || colors.muted }]}>{row.rankName || 'Chưa có hạng'}</Text> },
      { key: 'progress', label: 'Tiến độ hạng tiếp theo', flex: 1.1, render: (row: ManagementEntry) => <View style={{ gap: 5 }}><Text style={m.small}>{row.nextRankName ? `${row.nextRankName} · còn ${row.referralsToNextRank} lượt` : 'Không có hạng tiếp theo'}</Text><View style={{ height: 5, backgroundColor: colors.background, borderRadius: 3 }}><View style={{ height: 5, width: `${Math.max(0, Math.min(100, row.progressPercent))}%`, backgroundColor: colors.primary, borderRadius: 3 }} /></View></View> },
    ]),
    { key: 'reward', label: monthly ? 'Phần thưởng dự kiến' : 'Bộ phần thưởng', flex: 1.25, render: row => <View style={{ gap: 3 }}><Text style={m.text}>{row.rewards?.length ? `${row.rewards.reduce((sum, reward) => sum + reward.quantity, 0)} voucher · ${programMoney(row.totalRewardValue)}` : 'Chưa có phần thưởng'}</Text>{row.policyVersion != null ? <Text style={m.small}>Chính sách V{row.policyVersion}</Text> : row.periodType === 'LEGACY_MONTHLY' && <Text style={m.small}>Chính sách tháng cũ</Text>}</View> },
    { key: 'action', label: 'Thao tác', flex: .8, render: row => <Pressable accessibilityRole="link" onPress={() => onDetail(row.userId, `${year}-${month}`, year)} style={{ minHeight: 36, justifyContent: 'center' }}><Text style={m.link}>Xem chi tiết</Text></Pressable> },
  ];
  return <View style={m.panel}><ProgramTabs items={periodModes} value={kind} onChange={value => { setKind(value); setPage(1); }} />
    <View style={m.filters}><StoreSelect layout="year" label="Năm" value={year} options={yearOptions.map(value => ({ key: value, label: value }))} onChange={value => { setYear(value); if (value === current.slice(0, 4) && month > current.slice(5)) setMonth(current.slice(5)); setPage(1); }} />
      {monthly && <StoreSelect layout="month" label="Tháng" value={month} options={Array.from({ length: year === current.slice(0, 4) ? Number(current.slice(5)) : 12 }, (_, index) => ({ key: String(index + 1).padStart(2, '0'), label: String(index + 1) }))} onChange={value => { setMonth(value); setPage(1); }} />}
      <ProgramField label="Tìm người dùng" value={draftSearch} onChange={setDraftSearch} /><ProgramButton secondary title="Tìm kiếm" onPress={() => { setSearch(draftSearch.trim()); setPage(1); }} />
      {monthly ? <StoreSelect label="Phạm vi" value={topOnly} options={[{ key: 'true', label: 'Top 50' }, { key: 'false', label: 'Tất cả' }]} onChange={value => { setTopOnly(value); setPage(1); }} /> : <StoreSelect label="Rank" value={rank} options={[{ key: '', label: 'Tất cả' }, { key: '0', label: 'Chưa có hạng' }, ...(ranks.data ?? []).map(value => ({ key: String(value.rank), label: value.name }))]} onChange={value => { setRank(value); setPage(1); }} />}
    </View><Text style={m.small}>{monthly ? `Kỳ tháng ${Number(month)}/${year}` : `Kỳ năm ${year}`} · Thứ tự và phần thưởng theo chính sách của kỳ; kỳ đã chốt dùng kết quả lưu.</Text><Text style={m.small}>Tổng lượt và lượt chờ tính theo ngày đăng ký trong kỳ; lượt hợp lệ theo thời điểm đủ điều kiện. Tiến độ Rank thể hiện ngưỡng tối thiểu; hạng được xếp theo thứ tự cạnh tranh.</Text>
    <ManagementTable columns={columns} rows={data.data?.items ?? []} rowKey={row => row.userId} loading={data.loading} error={data.error} retry={() => setRevision(value => value + 1)} page={page} totalPages={data.data?.totalPages ?? 0} onPage={setPage} minWidth={monthly ? 1040 : 1240} />
  </View>;
}
