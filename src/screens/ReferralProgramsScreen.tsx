import { useState } from 'react';
import { Text, View } from 'react-native';
import { StoreDialog, StoreSelect } from '../components/stores/StoreControls';
import { ProgramButton, ProgramField, ProgramPage, ProgramPager, ProgramPanel, ProgramState, ProgramTabs, p, useProgramResource } from '../components/programs/ProgramUi';
import { ReferralConfigurationForm, type RewardVoucherOption } from '../components/programs/ReferralConfigurationForm';
import { programMoney, programStatus, readProgramPage, readReferralPeriod, referralPeriodRequest, referralPeriodTitle, validateReferralPublication, type ReferralGrant, type ReferralPeriod, type ReferralPeriodType, type ReferralResult } from '../features/referral-program';
import { ReferralProgramOverview } from '../components/programs/ReferralProgramOverview';
import { ReferralRewardTemplateManager } from '../components/programs/ReferralRewardTemplateManager';
import { api } from '../services/api';
import { vietnamMonth } from '../features/affiliate-management';

const readPeriods = (value: unknown) => readProgramPage<ReferralPeriod>(value);
const readResults = (value: unknown) => readProgramPage<ReferralResult>(value);
const readGrants = (value: unknown) => readProgramPage<ReferralGrant>(value);
type Relation = { id: string; displayName: string; referrerName: string; status: string; createdAt: string; qualifiedAt: string | null; month: string | null; reason: string };
const readRelations = (value: unknown) => readProgramPage<Relation>(value);
const readVouchers = (value: unknown): RewardVoucherOption[] => {
  const data = value as RewardVoucherOption[];
  if (!Array.isArray(data) || !data.every(item => item && typeof item.id === 'string' && typeof item.code === 'string' && typeof item.name === 'string' && typeof item.value === 'number' && Number.isFinite(item.value) && typeof item.minOrderAmount === 'number')) throw new Error('Không tải được voucher sàn.');
  return data;
};
const tabItems = [{ key: 'overview',label: 'Tổng quan' },{ key: 'configuration',label: 'Hạng và phần thưởng' },{ key: 'leaderboard',label: 'Bảng xếp hạng / kết quả' },{ key: 'referrals',label: 'Lượt giới thiệu' },{ key: 'grants',label: 'Lịch sử cấp thưởng' }];
const periodKinds = [{ key: 'MONTHLY_TOP',label: 'Top 50 hàng tháng' },{ key: 'ANNUAL_RANK',label: 'Hạng cuối năm' },{ key: 'LEGACY_MONTHLY',label: 'Lịch sử chính sách cũ' }];
const relationLabels: Record<string,string> = { PENDING: 'Chờ đủ điều kiện',HELD: 'Tạm giữ kiểm tra',INVALID: 'Không hợp lệ',QUALIFIED: 'Thành công' };
type Action = { path: string; title: string; text: string; body?: unknown };
export default function ReferralProgramsScreen() {
  const [revision,setRevision] = useState(0),[selected,setSelected] = useState(''),[tab,setTab] = useState('overview'),[page,setPage] = useState(1),[periodPage,setPeriodPage] = useState(1);
  const [creating,setCreating] = useState(false),[month,setMonth] = useState(vietnamMonth);
  const [periodType,setPeriodType] = useState<ReferralPeriodType>('MONTHLY_TOP'),[createType,setCreateType] = useState<'MONTHLY_TOP' | 'ANNUAL_RANK'>('MONTHLY_TOP');
  const [templateVersion,setTemplateVersion] = useState(0),[managingTemplates,setManagingTemplates] = useState(false);
  const [notice,setNotice] = useState(''),[error,setError] = useState(''),[busy,setBusy] = useState(false),[action,setAction] = useState<Action | null>(null);
  const [review,setReview] = useState<Relation | null>(null),[reviewStatus,setReviewStatus] = useState('HELD'),[reason,setReason] = useState('');
  const [relationScope,setRelationScope] = useState('all'),[relationStatus,setRelationStatus] = useState('');
  const periods = useProgramResource('/admin/referral-periods?periodType='+periodType+'&page='+periodPage+'&pageSize=12',readPeriods,revision);
  const id = selected || periods.data?.items[0]?.id || '';
  const detail = useProgramResource(id ? `/admin/referral-periods/${id}` : null,readReferralPeriod,revision);
  const vouchers = useProgramResource('/admin/referral-reward-templates',readVouchers,revision+templateVersion);
  const results = useProgramResource(id && tab === 'leaderboard' ? `/admin/referral-periods/${id}/results?page=${page}&pageSize=20` : null,readResults,revision);
  const grants = useProgramResource(id && tab === 'grants' ? `/admin/referral-periods/${id}/grants?page=${page}&pageSize=20` : null,readGrants,revision);
  const relations = useProgramResource(id && tab === 'referrals' ? `/admin/referrals?${relationScope === 'period' ? `periodId=${id}&` : ''}${relationStatus ? `status=${relationStatus}&` : ''}page=${page}&pageSize=20` : null,readRelations,revision);
  const refresh = () => setRevision(v => v+1);
  const chooseTab = (key: string) => { setTab(key); setPage(1); };
  const create = async () => {
    let request;
    try { request = referralPeriodRequest(month,createType); } catch (failure) { setError(failure instanceof Error ? failure.message : 'Kỳ chương trình không hợp lệ.'); return; }
    setBusy(true); setError('');
    try { const result = await api.request('/admin/referral-periods','POST',request) as { id: string }; setPeriodType(createType); setPeriodPage(1); setSelected(result.id); setCreating(false); setNotice('Đã tạo kỳ nháp. Cấu hình phần thưởng và ngân sách trước khi công bố.'); refresh(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Không tạo được kỳ.'); }
    finally { setBusy(false); }
  };
  const execute = async () => {
    if (!action || busy) return;
    setBusy(true); setError('');
    try { await api.request(action.path,'POST',action.body ?? {},`${action.path}/${detail.data?.revision ?? 0}`); setAction(null); setNotice('Đã xử lý yêu cầu. Kết quả và lịch sử đã được cập nhật.'); refresh(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Không xử lý được yêu cầu.'); }
    finally { setBusy(false); }
  };
  const reviewReferral = async () => {
    if (!review || !reason.trim()) { setError('Nhập lý do và bằng chứng kiểm tra.'); return; }
    setBusy(true); setError('');
    try { await api.request(`/admin/referrals/${review.id}/reviews`,'POST',{ status: reviewStatus,reason: reason.trim() }); setReview(null); setNotice('Đã lưu kết quả kiểm tra và lịch sử quản trị.'); refresh(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Không lưu được kết quả kiểm tra.'); }
    finally { setBusy(false); }
  };
  const period = detail.data;
  const kind = period?.periodType ?? periodType;
  const publish = (current: ReferralPeriod) => {
    const type = current.periodType ?? 'LEGACY_MONTHLY';
    const invalid = validateReferralPublication({ expectedRevision: current.revision,minOrderAmount: current.minOrderAmount,budget: current.budget,maximumParticipants: current.maximumParticipants,ranks: current.ranks,topRewards: current.topRewards },type);
    if (invalid) { setError(invalid); return; }
    setError(''); setAction({ path: `/admin/referral-periods/${current.id}/publication`,title: `Công bố ${referralPeriodTitle(current)}`,text: type === 'MONTHLY_TOP' ? 'Công bố voucher cho đủ nhóm Top 1–50. Hệ thống kiểm tra ngân sách và chương trình hạng năm đã công bố cùng năm; không trao thưởng hạng theo tháng.' : 'Công bố mốc hạng và bộ voucher cuối năm. Mỗi hạng chỉ một người; xét lượt năm từ cao xuống, mỗi người một hạng còn trống và phải đủ ngưỡng. Không cần đăng ký; ngân sách năm là dự toán. Lượt hợp lệ tính từ 01/01 đến hết năm, về 0 khi sang năm mới; quyền lợi đã công bố sẽ được bảo toàn.',body: { expectedRevision: current.revision } });
  };
  return <ProgramPage title="Giới thiệu bạn bè" subtitle="Top 50 nhận voucher theo tháng; hạng tính trong năm dương lịch và nhận voucher khi tổng kết cuối năm." action={<ProgramButton title="Tạo chương trình" onPress={() => { const type = periodType === 'ANNUAL_RANK' ? 'ANNUAL_RANK' : 'MONTHLY_TOP'; setCreateType(type); setMonth(type === 'ANNUAL_RANK' ? vietnamMonth().slice(0,4) : vietnamMonth()); setCreating(true); setError(''); }} />}>
    <ProgramTabs items={periodKinds} value={periodType} onChange={value => { setPeriodType(value as ReferralPeriodType); setSelected(''); setPeriodPage(1); setPage(1); setTab('overview'); setNotice(''); setError(''); }} />
    {!!notice && <Text accessibilityLiveRegion="polite" style={p.notice}>{notice}</Text>}{!!error && !creating && !action && !review && <Text role="alert" style={p.error}>{error}</Text>}
    <ProgramState loading={periods.loading} error={periods.error} empty={!periods.loading && !periods.error && !periods.data?.items.length ? 'Chưa có kỳ chương trình. Tạo bản nháp để bắt đầu.' : undefined} retry={refresh} />
    {!!periods.data?.items.length && <><View style={p.row}><StoreSelect label="Kỳ chương trình" value={id} options={periods.data.items.map(item => ({ key: item.id,label: `${referralPeriodTitle(item)} · ${programStatus[item.status] ?? item.status}` }))} onChange={value => { setSelected(value); setPage(1); setNotice(''); }} /><ProgramButton secondary title="Làm mới" onPress={refresh} /></View><ProgramPager page={periodPage} totalPages={periods.data.totalPages} onChange={value => { setPeriodPage(value); setSelected(''); }} /></>}
    <ProgramState loading={detail.loading} error={detail.error} retry={refresh} />
    {period && <><ProgramPanel><View style={[p.row,{ justifyContent: 'space-between' }]}>
      <View style={{ gap: 5 }}><Text style={p.heading}>{referralPeriodTitle(period)}</Text><Text style={p.muted}>{programStatus[period.status] ?? period.status} · Ngân sách {programMoney(period.budget)}</Text>
        <Text style={p.muted}>{kind === 'MONTHLY_TOP' ? `Top tháng tối đa 50 vị trí · ${period.parentAnnualId ? `Đơn hợp lệ từ ${programMoney(period.minOrderAmount)} (kế thừa kỳ năm)` : 'Điều kiện đơn kế thừa chương trình hạng năm khi công bố'}` : `Đơn hợp lệ từ ${programMoney(period.minOrderAmount)}`}</Text>
        {kind === 'ANNUAL_RANK' && <Text style={p.muted}>Tích lũy lượt trong năm {period.month}; đặt lại từ 01/01 năm sau. Chỉ trao thưởng hạng khi tổng kết cuối năm.</Text>}
      </View>
      <View style={p.row}>{period.status === 'DRAFT' && kind !== 'LEGACY_MONTHLY' && <ProgramButton title="Công bố chương trình" onPress={() => publish(period)} />}
        {period.status === 'PUBLISHED' && <ProgramButton secondary title={kind === 'ANNUAL_RANK' ? 'Tổng kết cuối năm' : 'Chốt kết quả tháng'} onPress={() => { setError(''); setAction({ path: `/admin/referral-periods/${id}/closure`,title: `Chốt ${referralPeriodTitle(period)}`,text: kind === 'ANNUAL_RANK' ? 'Chỉ tổng kết khi năm dương lịch đã kết thúc theo giờ Việt Nam và đã xử lý đủ lượt hợp lệ. Lưu hạng cuối năm: mỗi hạng một người, xét từ cao xuống và đủ ngưỡng tối thiểu; hạng không đủ điều kiện để trống. Chỉ cấp bộ voucher của hạng được xếp.' : 'Chỉ chốt khi tháng đã kết thúc theo giờ Việt Nam và xử lý đủ lượt hợp lệ. Lưu kết quả và cấp voucher Top theo các nhóm đã công bố.',body: { expectedRevision: period.revision } }); }} />}
      </View>
    </View></ProgramPanel>
      <ProgramTabs items={tabItems.map(item => item.key === 'leaderboard' ? { ...item,label: kind === 'ANNUAL_RANK' ? 'Rank hàng năm' : 'Bảng xếp hạng tháng' } : item)} value={tab} onChange={chooseTab} />
      {tab === 'overview' && period.stats && <ReferralProgramOverview stats={period.stats} periodType={kind} />}
      {tab === 'configuration' && <><View style={p.row}><ProgramButton secondary title="Quản lý mẫu voucher thưởng" onPress={() => setManagingTemplates(true)} /><Text style={p.muted}>Mệnh giá và điều kiện lấy từ mẫu thật; bộ quà và số lượng được cấu hình bên dưới.</Text></View><ProgramState loading={vouchers.loading} error={vouchers.error} retry={() => setTemplateVersion(v => v+1)} /><ReferralConfigurationForm key={`${period.id}/${period.revision}`} period={period} vouchers={vouchers.data ?? []} onSaved={() => { setNotice('Đã lưu cấu hình. Bản nháp chưa phát sinh cam kết thưởng.'); refresh(); }} /></>}
      {tab === 'leaderboard' && <ProgramPanel title={period.status === 'CLOSED' ? 'Kết quả đã chốt' : kind === 'ANNUAL_RANK' ? 'Hạng trong năm' : 'Bảng Top 50 tháng'}><ProgramState loading={results.loading} error={results.error} empty={!results.loading && !results.error && !results.data?.items.length ? 'Chưa có người dùng đủ điều kiện xếp hạng.' : undefined} retry={refresh} />{results.data?.items.map(row => <View key={row.userId} style={p.line}><View style={p.row}>{kind !== 'ANNUAL_RANK' && <Text style={p.heading}>#{row.position ?? '—'}</Text>}<Text style={[p.label,{ flex: 1 }]}>{row.displayName}</Text><Text style={p.label}>{row.rankName}</Text><Text style={p.muted}>{row.successfulReferrals} lượt thành công</Text></View><View style={p.row}>{kind !== 'MONTHLY_TOP' && <Text style={p.muted}>{kind === 'LEGACY_MONTHLY' ? 'Thưởng hạng (chính sách cũ)' : 'Thưởng hạng cuối năm'}: {row.rankRewards?.length ? `${row.rankRewards.reduce((sum,reward) => sum+reward.quantity,0)} voucher · ${programMoney(row.totalRewardValue ?? row.rankRewards.reduce((sum,reward) => sum+reward.quantity*reward.value,0))}` : row.rankReward ? `${row.rankReward.quantity} × ${programMoney(row.rankReward.value)}` : 'Chưa đạt hạng có thưởng'}</Text>}{kind !== 'ANNUAL_RANK' && <Text style={p.muted}>Thưởng Top tháng: {row.topReward ? `${row.topReward.quantity} × ${programMoney(row.topReward.value)}` : 'Không có'}</Text>}</View></View>)}<ProgramPager page={page} totalPages={results.data?.totalPages ?? 0} onChange={setPage} /></ProgramPanel>}
      {tab === 'grants' && <ProgramPanel title="Lịch sử cấp thưởng"><ProgramState loading={grants.loading} error={grants.error} empty={!grants.loading && !grants.error && !grants.data?.items.length ? 'Chưa có nhóm voucher được cấp trong kỳ này.' : undefined} retry={refresh} />{grants.data?.items.map(grant => <View key={grant.id} style={p.line}><View style={[p.row,{ justifyContent: 'space-between' }]}><Text style={p.label}>{programStatus[grant.type] ?? grant.type} · {grant.name}</Text><Text style={p.muted}>{programStatus[grant.status] ?? grant.status}</Text></View><Text style={p.label}>Người nhận: {grant.displayName || 'Thành viên'}</Text>{grant.issuedAt && <Text style={p.muted}>Trao thưởng {new Date(grant.issuedAt).toLocaleString('vi-VN')}</Text>}<Text style={p.muted}>{grant.quantity} voucher · Tổng {programMoney(grant.totalValue ?? grant.quantity*grant.value)} · {grant.expiresAt ? `Hạn ${new Date(grant.expiresAt).toLocaleDateString('vi-VN')}` : 'Chưa cấp voucher'}</Text>{grant.position != null && <Text style={p.muted}>Kết quả đã chốt: hạng {grant.rank} · Vị trí #{grant.position} · {grant.successfulReferrals} lượt thành công</Text>}{grant.vouchers?.map(voucher => <View key={voucher.id} style={{ gap: 4, padding: 10, borderWidth: 1, borderColor: '#E8E8ED', borderRadius: 8 }}><Text selectable style={p.label}>{voucher.code} · {({ AVAILABLE: 'Có thể sử dụng', USED: 'Đã sử dụng', EXPIRED: 'Đã hết hạn', HELD: 'Tạm giữ', REVOKED: 'Đã thu hồi', UNAVAILABLE: 'Chưa thể dùng', UPCOMING: 'Chưa đến ngày dùng' } as Record<string, string>)[voucher.status] ?? voucher.status}</Text><Text style={p.muted}>Hạn {new Date(voucher.expiresAt).toLocaleString('vi-VN')}{voucher.usedAt ? ` · Đã dùng ${new Date(voucher.usedAt).toLocaleString('vi-VN')}` : ''}</Text></View>)}{!!grant.error && <Text role="alert" style={p.error}>{grant.error}</Text>}{grant.status === 'FAILED' && <ProgramButton secondary title="Thử cấp lại" onPress={() => { setError(''); setAction({ path: `/admin/referral-grants/${grant.id}/retries`,title: 'Cấp lại phần thưởng',text: 'Hệ thống chỉ cấp những voucher còn thiếu của nhóm thưởng, không cấp trùng voucher đã phát hành.' }); }} />}</View>)}<ProgramPager page={page} totalPages={grants.data?.totalPages ?? 0} onChange={setPage} /></ProgramPanel>}
      {tab === 'referrals' && <ProgramPanel title="Quản lý lượt giới thiệu"><View style={p.row}><StoreSelect label="Phạm vi" value={relationScope} options={[{ key: 'all',label: 'Toàn bộ lượt giới thiệu' },{ key: 'period',label: 'Đã đủ điều kiện trong kỳ' }]} onChange={value => { setRelationScope(value); setPage(1); }} /><StoreSelect label="Trạng thái lượt giới thiệu" value={relationStatus} options={[{ key: '',label: 'Tất cả' },...Object.entries(relationLabels).map(([key,label]) => ({ key,label }))]} onChange={value => { setRelationStatus(value); setPage(1); }} /></View><ProgramState loading={relations.loading} error={relations.error} empty={!relations.loading && !relations.error && !relations.data?.items.length ? 'Chưa có lượt giới thiệu trong mục này.' : undefined} retry={refresh} />{relations.data?.items.map(relation => <View key={relation.id} style={p.line}><View style={[p.row,{ justifyContent: 'space-between' }]}><View style={{ gap: 4 }}><Text style={p.label}>{relation.displayName}</Text><Text style={p.muted}>Người giới thiệu: {relation.referrerName} · {relationLabels[relation.status] ?? relation.status}</Text><Text style={p.muted}>Đăng ký {new Date(relation.createdAt).toLocaleDateString('vi-VN')}{relation.month ? ` · Tính vào tháng ${relation.month}` : ' · Chưa đủ điều kiện'}</Text>{!!relation.reason && <Text style={p.muted}>{relation.reason}</Text>}</View><ProgramButton secondary title="Kiểm tra" onPress={() => { setReview(relation); setReason(''); setReviewStatus('HELD'); setError(''); }} /></View></View>)}<ProgramPager page={page} totalPages={relations.data?.totalPages ?? 0} onChange={setPage} /></ProgramPanel>}
    </>}
    {managingTemplates && <ReferralRewardTemplateManager vouchers={vouchers.data ?? []} onClose={() => setManagingTemplates(false)} onSaved={() => { setManagingTemplates(false); setTemplateVersion(v => v+1); setNotice('Đã lưu mẫu voucher riêng. Các kỳ đã công bố và voucher đã cấp giữ nguyên snapshot.'); }} />}
    <StoreDialog visible={creating} title="Tạo kỳ chương trình" onClose={() => { if (!busy) setCreating(false); }}><View style={{ gap: 16 }}>
      <StoreSelect label="Loại chương trình" value={createType} options={periodKinds.filter(item => item.key !== 'LEGACY_MONTHLY')} onChange={value => { const type = value as 'MONTHLY_TOP' | 'ANNUAL_RANK'; setCreateType(type); setMonth(type === 'ANNUAL_RANK' ? vietnamMonth().slice(0,4) : vietnamMonth()); setError(''); }} />
      <ProgramField label={createType === 'ANNUAL_RANK' ? 'Năm (YYYY)' : 'Tháng (YYYY-MM)'} value={month} onChange={setMonth} />
      <Text style={p.muted}>{createType === 'ANNUAL_RANK' ? 'Cấu hình 5 hạng và voucher cuối năm. Số lượt chỉ tính trong năm dương lịch, không cộng dồn từ năm trước.' : 'Cấu hình voucher cho đủ nhóm Top 1–50 hàng tháng. Phải công bố chương trình hạng năm cùng năm trước khi công bố kỳ tháng.'}</Text><Text style={p.muted}>Kỳ mới được tạo ở trạng thái nháp; chưa trao voucher và chưa công bố phần thưởng.</Text>
      {!!error && <Text role="alert" style={p.error}>{error}</Text>}<ProgramButton title={busy ? 'Đang tạo…' : 'Tạo bản nháp'} onPress={() => void create()} disabled={busy} />
    </View></StoreDialog>
    <StoreDialog visible={!!action} title={action?.title ?? ''} onClose={() => { if (!busy) setAction(null); }}><View style={{ gap: 16 }}><Text style={p.muted}>{action?.text}</Text>{!!error && <Text role="alert" style={p.error}>{error}</Text>}<ProgramButton title={busy ? 'Đang xử lý…' : 'Xác nhận'} disabled={busy} onPress={() => void execute()} /></View></StoreDialog>
    <StoreDialog visible={!!review} title="Kiểm tra lượt giới thiệu" onClose={() => { if (!busy) setReview(null); }}><View style={{ gap: 16 }}><Text style={p.label}>{review?.displayName}</Text><StoreSelect label="Kết quả kiểm tra" value={reviewStatus} options={[{ key: 'HELD',label: 'Tạm giữ để kiểm tra' },{ key: 'INVALID',label: 'Không hợp lệ' },...(review?.qualifiedAt ? [{ key: 'QUALIFIED',label: 'Khôi phục lượt thành công đã ghi nhận' }] : [{ key: 'PENDING',label: 'Tiếp tục chờ đủ điều kiện' }])]} onChange={setReviewStatus} /><ProgramField multiline label="Lý do và bằng chứng" value={reason} onChange={setReason} /><Text style={p.muted}>Không kết luận gian lận chỉ vì trùng IP hoặc thiết bị. Các thay đổi được lưu lịch sử quản trị.</Text>{!!error && <Text role="alert" style={p.error}>{error}</Text>}<ProgramButton title={busy ? 'Đang lưu…' : 'Lưu kết quả kiểm tra'} disabled={busy || !reason.trim()} onPress={() => void reviewReferral()} /></View></StoreDialog>
  </ProgramPage>;
}
