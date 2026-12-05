import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { ArrowLeft, TriangleAlert } from 'lucide-react-native';
import { useSession } from '../auth/SessionProvider';
import { vietnamMonth } from '../features/affiliate-management';
import { managementDateRange, managementQuery, readReferrer, readRelations, readRewardHistory, referralDate, type ManagementGrant, type ReferralRelation } from '../features/referral-management';
import { programMoney } from '../features/referral-program';
import { ProgramButton, ProgramField, ProgramPage, ProgramState, ProgramTabs, useProgramResource } from '../components/programs/ProgramUi';
import { StoreSelect } from '../components/stores/StoreControls';
import { ManagementBadge, ManagementTable, ManagementUser, m, type ManagementColumn } from '../components/referral-management/ManagementUi';
import { colors } from '../theme';

export default function ReferralReferrerScreen() {
  const params = useLocalSearchParams<{ id: string; month?: string; year?: string }>(); const { user } = useSession();
  const id = typeof params.id === 'string' ? params.id : ''; const month = typeof params.month === 'string' ? params.month : vietnamMonth(); const year = typeof params.year === 'string' ? params.year : month.slice(0, 4);
  const [tab, setTab] = useState('referrals'); const [status, setStatus] = useState(''); const [search, setSearch] = useState(''); const [draft, setDraft] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [dates, setDates] = useState({ from: '', to: '' }); const [filterError, setFilterError] = useState(''); const [page, setPage] = useState(1); const [revision, setRevision] = useState(0);
  const base = `/admin/referral-management/referrers/${encodeURIComponent(id)}`;
  const detail = useProgramResource(id ? `${base}?${managementQuery({ month, year })}` : null, readReferrer, revision);
  const relations = useProgramResource(id && tab === 'referrals' ? `${base}/referrals?${managementQuery({ page, pageSize: 20, search, status, from: dates.from || undefined, to: dates.to || undefined })}` : null, readRelations, revision);
  const rewards = useProgramResource(id && tab === 'rewards' ? `${base}/rewards?${managementQuery({ page, pageSize: 20 })}` : null, readRewardHistory, revision);
  const sensitive = user?.roles.includes('SuperAdmin'); const refresh = () => setRevision(value => value + 1);
  const relationColumns: ManagementColumn<ReferralRelation>[] = [
    { key: 'index', label: 'STT', flex: .4, render: (_, index) => <Text style={m.text}>{(page - 1) * 20 + index + 1}</Text> },
    { key: 'user', label: 'Người được giới thiệu', flex: 1.4, render: row => <ManagementUser name={row.displayName} code={row.accountCode} /> },
    { key: 'registered', label: 'Ngày đăng ký', flex: 1, render: row => <Text style={m.small}>{referralDate(row.registeredAt)}</Text> },
    { key: 'order', label: 'Đơn đầu tiên', flex: 1.1, render: row => <View><Text style={m.text}>{row.firstOrderCode || 'Chưa đặt hàng'}</Text><Text style={m.small}>{row.firstOrderStatus || '—'}</Text></View> },
    { key: 'device', label: 'Thiết bị đăng ký', flex: 1.2, render: row => <Text selectable style={m.small}>{sensitive ? row.deviceId || 'Chưa ghi nhận' : 'Ẩn theo phân quyền'}</Text> },
    { key: 'ip', label: 'IP đăng ký', flex: .9, render: row => <Text selectable style={m.small}>{sensitive ? row.ipAddress || 'Chưa ghi nhận' : 'Ẩn theo phân quyền'}</Text> },
    { key: 'status', label: 'Trạng thái hợp lệ', flex: 1.3, render: row => <ManagementBadge status={row.eligibilityStatus} /> },
    { key: 'qualified', label: 'Ghi nhận hợp lệ', flex: 1, render: row => <Text style={m.small}>{referralDate(row.qualifiedAt)}</Text> },
    { key: 'action', label: 'Thao tác', flex: .9, render: row => <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/referrals/[id]/invited/[referralId]', params: { id, referralId: row.id } })} style={{ minHeight: 36, justifyContent: 'center' }}><Text style={m.link}>Xem chi tiết</Text></Pressable> },
  ];
  const rewardColumns: ManagementColumn<ManagementGrant>[] = [
    { key: 'period', label: 'Kỳ nhận thưởng', render: row => <Text style={m.text}>{row.month}</Text> },
    { key: 'position', label: 'Top / Rank', render: row => <Text style={m.strong}>{row.periodType === 'ANNUAL_RANK' ? `Rank ${row.rank ?? '—'}` : row.type === 'RANK' ? `Hạng tháng cũ ${row.rank ?? '—'}` : `Top ${row.position ?? '—'}`}</Text> },
    { key: 'reward', label: 'Bộ voucher', flex: 2, render: row => <View style={{ gap: 4 }}>{row.rewards?.length ? row.rewards.map((reward, index) => <Text key={index} style={m.small}>{reward.quantity} × {reward.name || 'Voucher'} · {programMoney(reward.value ?? 0)}</Text>) : <Text style={m.text}>{row.quantity} × {row.name || 'Voucher'} · {programMoney(row.value)}</Text>}</View> },
    { key: 'date', label: 'Thời gian cấp', render: row => <Text style={m.small}>{referralDate(row.issuedAt)}</Text> },
    { key: 'status', label: 'Trạng thái', render: row => <ManagementBadge status={row.status} /> },
    { key: 'codes', label: 'Chi tiết voucher', flex: 2, render: row => <View style={{ gap: 3 }}>{row.vouchers?.length ? row.vouchers.map(voucher => <Text selectable key={voucher.id} style={m.small}>{voucher.code} · {voucher.status} · Hạn {referralDate(voucher.expiresAt)}</Text>) : <Text style={m.small}>Chưa cấp mã voucher</Text>}</View> },
  ];
  const data = detail.data;
  return <ProgramPage title="Chi tiết người giới thiệu" subtitle="Thông tin tài khoản, hoạt động giới thiệu và lịch sử nhận thưởng."><Pressable accessibilityRole="link" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', minHeight: 36 }}><ArrowLeft size={18} color={colors.primary} /><Text style={m.link}>Quay lại bảng xếp hạng</Text></Pressable><ProgramState loading={detail.loading} error={detail.error} retry={refresh} />
    {data && <><View style={m.panel}><ManagementUser name={data.user.fullName} avatar={data.user.avatarUrl} code={data.user.accountCode} /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>{[
      ['Email', data.user.email || 'Chưa ghi nhận'], ['Điện thoại', data.user.phone || 'Chưa ghi nhận'], ['Ngày tham gia', referralDate(data.user.createdAt)], ['Mã giới thiệu', data.user.referralCode], ['Tài khoản', data.user.status === 1 ? 'Đang hoạt động' : 'Tạm khóa'], ['Rank hiện tại', data.rankName || 'Chưa có hạng'], [`Top tháng ${month}`, data.monthlyPosition ? `#${data.monthlyPosition}` : 'Chưa xếp hạng'], [`Vị trí năm ${year}`, data.annualPosition ? `#${data.annualPosition}` : 'Chưa xếp hạng'],
    ].map(([label, value]) => <View key={label} style={{ flexBasis: 180, flexGrow: 1, gap: 4 }}><Text style={m.small}>{label}</Text><Text selectable style={m.strong}>{value}</Text></View>)}</View></View>
    {!!data.warnings.length && <View style={[m.panel, { backgroundColor: '#FFFAF0' }]}><View style={{ flexDirection: 'row', gap: 8 }}><TriangleAlert size={18} color="#AC791A" /><Text style={m.strong}>Dấu hiệu cần kiểm tra</Text></View>{data.warnings.map((warning, index) => <Text key={index} style={m.text}>{warning}</Text>)}<Text style={m.small}>Trùng thiết bị hoặc IP là dấu hiệu cần xem xét, không tự động kết luận gian lận.</Text></View>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{[{ key: 'total', label: 'Tổng lượt từ trước đến nay' }, { key: 'qualified', label: 'Tổng lượt hợp lệ' }, { key: 'pending', label: 'Chưa đủ điều kiện' }, { key: 'invalid', label: 'Không hợp lệ' }, { key: 'monthQualified', label: `Hợp lệ tháng ${month}` }, { key: 'yearQualified', label: `Hợp lệ năm ${year}` }].map(item => <View key={item.key} style={[m.panel, { flex: 1, minWidth: 145, gap: 8 }]}><Text style={m.small}>{item.label}</Text><Text style={m.heading}>{data.stats[item.key as keyof typeof data.stats].toLocaleString('vi-VN')}</Text></View>)}</View>
    <View style={m.panel}><ProgramTabs items={[{ key: 'referrals', label: 'Lịch sử giới thiệu' }, { key: 'rewards', label: 'Lịch sử nhận thưởng' }]} value={tab} onChange={value => { setTab(value); setPage(1); }} />
      {tab === 'referrals' ? <><View style={m.filters}><ProgramField label="Tìm người được mời" value={draft} onChange={setDraft} /><StoreSelect label="Trạng thái" value={status} options={[{ key: '', label: 'Tất cả' }, { key: 'NO_ORDER', label: 'Chưa đặt hàng' }, { key: 'PROCESSING', label: 'Đang xử lý' }, { key: 'SHIPPING', label: 'Đang giao hàng' }, { key: 'PROTECTION', label: 'Trong 7 ngày bảo vệ' }, { key: 'QUALIFIED', label: 'Hợp lệ' }, { key: 'CANCELLED_OR_RETURNED', label: 'Đơn hủy / hoàn' }, { key: 'INVALID', label: 'Không hợp lệ' }, { key: 'HELD', label: 'Tạm giữ' }, { key: 'PENDING', label: 'Chờ điều kiện khác' }]} onChange={value => { setStatus(value); setPage(1); }} /><ProgramField label="Từ ngày (YYYY-MM-DD)" value={from} onChange={setFrom} /><ProgramField label="Đến ngày (YYYY-MM-DD)" value={to} onChange={setTo} /><ProgramButton secondary title="Lọc dữ liệu" onPress={() => { try { setDates(managementDateRange(from, to)); setSearch(draft.trim()); setFilterError(''); setPage(1); } catch (failure) { setFilterError(failure instanceof Error ? failure.message : 'Khoảng ngày không hợp lệ.'); } }} /></View>{!!filterError && <Text role="alert" style={{ color: colors.primary }}>{filterError}</Text>}<ManagementTable columns={relationColumns} rows={relations.data?.items ?? []} rowKey={row => row.id} loading={relations.loading} error={relations.error} retry={refresh} page={page} totalPages={relations.data?.totalPages ?? 0} onPage={setPage} minWidth={1500} /></> : <ManagementTable columns={rewardColumns} rows={rewards.data?.items ?? []} rowKey={row => row.id} loading={rewards.loading} error={rewards.error} retry={refresh} page={page} totalPages={rewards.data?.totalPages ?? 0} onPage={setPage} minWidth={1000} />}
    </View></>}
  </ProgramPage>;
}
