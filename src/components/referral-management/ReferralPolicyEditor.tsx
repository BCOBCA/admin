import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ArrowLeft, ArrowRight, Check, Columns2, Eye, Plus, Save } from 'lucide-react-native';
import { colors } from '../../theme';
import type { ReferralPolicy } from '../../features/referral-management';
import { programMoney, type ReferralConfiguration, type ReferralRank, type TopReward } from '../../features/referral-program';
import { nextPolicyPeriod, policyBudget, policyEffectiveFrom, policyPeriodKey, validatePolicyConfiguration, type PolicyKind } from '../../features/referral-policy-editor';
import { api } from '../../services/api';
import { ProgramField, ProgramPanel, p } from '../programs/ProgramUi';
import { StoreSelect } from '../stores/StoreControls';
import { PolicyRewardCards } from './PolicyRewardCards';
import { PolicyRewardTable } from './PolicyRewardTable';
import { PolicyBundleEditor } from './PolicyBundleEditor';
import { PolicyActionButton } from './PolicyActionButton';

function blankConfiguration(kind: PolicyKind): ReferralConfiguration {
  return { expectedRevision: 0,minOrderAmount: 0,budget: 0,maximumParticipants: 0,topRewards: [],ranks: kind === 'MONTHLY_TOP' ? [] : ['Đồng','Bạc','Vàng','Bạch kim','Kim cương'].map((name,i) => ({ rank: i+1,name,icon: 'award',color: '#DF403B',minSuccessfulReferrals: 0,reward: null,rewards: [] })) };
}
export function ReferralPolicyEditor({ source,kind,onSaved,onClose }: { source: ReferralPolicy | null; kind: PolicyKind; onSaved: () => void; onClose: () => void }) {
  const editingDraft = source?.status === 'DRAFT';
  const currentPeriod = policyPeriodKey(new Date().toISOString(),kind);
  const scheduledDraft = editingDraft && policyPeriodKey(source.effectiveFrom,kind) > currentPeriod;
  const [configuration,setConfiguration] = useState<ReferralConfiguration>(() => structuredClone(source?.configuration ?? blankConfiguration(kind)));
  const [name,setName] = useState(editingDraft ? source.name : source ? `${source.name} · cập nhật` : kind === 'MONTHLY_TOP' ? 'Chính sách Top 50 tháng' : 'Chính sách Rank năm');
  const [effective,setEffective] = useState(scheduledDraft ? policyPeriodKey(source.effectiveFrom,kind) : currentPeriod);
  const [announcement,setAnnouncement] = useState(editingDraft ? source.announcement || '' : '');
  const [error,setError] = useState(''),[busy,setBusy] = useState(false),[step,setStep] = useState(0),[compare,setCompare] = useState(false),[row,setRow] = useState<number | null>(null);
  const [savedDraft,setSavedDraft] = useState<ReferralPolicy | null>(editingDraft ? source : null);
  const [application,setApplication] = useState(scheduledDraft ? 'scheduled' : 'current');
  const monthly = kind === 'MONTHLY_TOP';
  const rows = monthly ? configuration.topRewards : configuration.ranks;
  const next = () => {
    setError('');
    try {
      if (!name.trim()) throw new Error('Nhập tên chính sách.');
      policyEffectiveFrom(effective,kind);
      if (!Number.isFinite(configuration.minOrderAmount) || configuration.minOrderAmount < 0) throw new Error('Giá trị đơn tối thiểu không hợp lệ.');
      const invalid = step === 1 ? validatePolicyConfiguration(configuration,kind,true) : '';
      if (invalid) throw new Error(invalid);
      setStep(value => Math.min(2,value+1));
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Vui lòng kiểm tra thông tin.'); }
  };
  const updateRow = (value: TopReward | ReferralRank) => setConfiguration(old => monthly ? { ...old,topRewards: row === old.topRewards.length ? [...old.topRewards,value as TopReward] : old.topRewards.map((item,index) => index === row ? value as TopReward : item) } : { ...old,ranks: old.ranks.map((item,index) => index === row ? value as ReferralRank : item) });
  const nextPosition = Math.max(0,...configuration.topRewards.map(top => top.toPosition))+1;
  const newTop: TopReward = { name: `Top ${nextPosition}`,fromPosition: nextPosition,toPosition: nextPosition,minSuccessfulReferrals: 1,reward: { voucherId: '',quantity: 1,validDays: 30,minSuccessfulReferrals: 1 },rewards: [] };
  const save = async (publish: boolean) => {
    setError('');
    try {
      if (!name.trim()) throw new Error('Nhập tên chính sách.');
      const effectiveFrom = policyEffectiveFrom(effective,kind);
      const invalid = validatePolicyConfiguration(configuration,kind,publish); if (invalid) throw new Error(invalid);
      if (publish && !announcement.trim()) throw new Error('Nhập nội dung thông báo thay đổi trước khi công bố.');
      setBusy(true);
      const payload = { name: name.trim(),periodType: kind,effectiveFrom,configuration: { ...configuration,budget: policyBudget(configuration,kind) ?? 0,maximumParticipants: 0 },announcement,sourcePolicyId: source && !editingDraft ? source.id : undefined,expectedRevision: savedDraft?.revision };
      const draft = await api.request(savedDraft ? `/admin/referral-management/policies/${savedDraft.id}` : '/admin/referral-management/policies',savedDraft ? 'PUT' : 'POST',payload) as ReferralPolicy;
      if (!draft || typeof draft.id !== 'string' || !Number.isInteger(draft.revision)) throw new Error('Phản hồi lưu chính sách không hợp lệ. Vui lòng tải lại chính sách trước khi thử lại.');
      setSavedDraft(draft);
      if (publish) await api.request(`/admin/referral-management/policies/${draft.id}/${application === 'current' ? 'apply-current' : 'publication'}`,'POST',{ expectedRevision: draft.revision });
      onSaved();
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Không lưu được chính sách.'); }
    finally { setBusy(false); }
  };
  return <View style={{ gap: 12 }}>
    <View style={[p.row,{ justifyContent: 'space-between' }]}><Pressable accessibilityRole="button" disabled={busy} onPress={onClose} style={[p.row,{ minHeight: 40 }]}><ArrowLeft size={18} color={colors.primary} /><Text style={[p.label,{ color: colors.primary }]}>Quay lại chính sách</Text></Pressable><Text style={p.muted}>{editingDraft ? 'Đang sửa bản nháp' : 'Chưa áp dụng thay đổi'}</Text></View>
    <ProgramPanel compact title={`${source ? 'Cập nhật' : 'Thiết lập'} ${monthly ? 'thưởng Top tháng' : 'thưởng Rank năm'}`}>
      <Text style={p.muted}>{source ? `Tạo từ phiên bản ${source.version}. Chính sách đang chạy được giữ nguyên cho đến ngày áp dụng mới.` : 'Hoàn thành 3 bước để bắt đầu áp dụng chính sách thưởng.'}</Text>
      <View style={[p.row,{ alignItems: 'stretch', gap: 8 }]}>{['Thông tin chung','Cấu hình phần thưởng','Xem lại & áp dụng'].map((label,index) => <View key={label} style={{ flexGrow: 1,flexBasis: 170,minWidth: 0,flexDirection: 'row',alignItems: 'center',gap: 6,padding: 8,borderRadius: 6,backgroundColor: step === index ? colors.primarySoft : colors.background }}><View style={{ width: 20,height: 20,borderRadius: 10,alignItems: 'center',justifyContent: 'center',backgroundColor: step >= index ? colors.primary : colors.border }}>{step > index ? <Check size={14} color={colors.surface} /> : <Text style={[p.label,{ color: step >= index ? colors.surface : colors.muted }]}>{index+1}</Text>}</View><Text style={[p.label,{ flex: 1,color: step === index ? colors.primary : colors.muted }]}>{label}</Text></View>)}</View>
      {step === 0 && <View style={{ gap: 12,paddingVertical: 4 }}><Text style={[p.heading,{ fontSize: 14,lineHeight: 20 }]}>Thông tin chung</Text><StoreSelect label="Thời điểm áp dụng" value={application} options={[{ key: 'scheduled',label: 'Đặt lịch từ kỳ đã chọn' },{ key: 'current',label: 'Áp dụng ngay kỳ hiện tại (test)' }]} onChange={value => { setApplication(value); setEffective(value === 'current' ? policyPeriodKey(new Date().toISOString(),kind) : source ? nextPolicyPeriod(new Date().toISOString(),kind) : policyPeriodKey(new Date().toISOString(),kind)); }} /><View style={p.row}><ProgramField label="Tên chính sách" value={name} onChange={setName} /><ProgramField label={monthly ? 'Bắt đầu từ tháng (YYYY-MM)' : 'Bắt đầu từ năm (YYYY)'} value={effective} onChange={setEffective} editable={application !== 'current'} hint={application === 'current' ? 'Cập nhật ngay kỳ đang chạy để kiểm thử.' : 'Áp dụng lúc 00:00 theo giờ Việt Nam.'} /></View>{application === 'current' && <Text style={[p.muted,{ backgroundColor: colors.primarySoft,padding: 12,borderRadius: 6 }]}>Chế độ test thay bảng thưởng của kỳ chưa chốt ngay khi xác nhận. Lượt hợp lệ đã ghi nhận và các kỳ đã chốt được giữ nguyên. Nếu thử Top tháng, áp dụng Rank năm hiện tại trước.</Text>}<View style={[p.row,{ alignItems: 'flex-start' }]}><ProgramField numeric label="Giá trị đơn tối thiểu để tính lượt hợp lệ (đ)" hint="Nhập 0 nếu không yêu cầu giá trị tối thiểu." value={String(configuration.minOrderAmount)} onChange={text => setConfiguration(old => ({ ...old,minOrderAmount: Number(text) }))} /></View></View>}
      {step === 1 && <View style={{ gap: 12,paddingVertical: 4 }}><View style={[p.row,{ justifyContent: 'space-between' }]}><View style={{ flex: 1,minWidth: 200,gap: 4 }}><Text style={[p.heading,{ fontSize: 14,lineHeight: 20 }]}>{monthly ? 'Phần thưởng theo nhóm Top' : 'Phần thưởng cho từng hạng'}</Text><Text style={p.muted}>Nhấn một mốc để nhập phần thưởng hoặc tìm voucher có sẵn. {monthly ? 'Cấu hình đủ Top 1–50.' : 'Ngưỡng lượt hợp lệ của 5 hạng cần tăng dần.'}</Text></View>{monthly && <PolicyActionButton icon={Plus} title="Thêm mốc Top" disabled={nextPosition > 50} onPress={() => setRow(rows.length)} />}</View><PolicyRewardCards configuration={configuration} kind={kind} onEdit={setRow} /></View>}
      {step === 2 && <View style={{ gap: 12,paddingVertical: 4 }}><Text style={[p.heading,{ fontSize: 14,lineHeight: 20 }]}>Kiểm tra trước khi áp dụng</Text><View style={{ backgroundColor: colors.background,padding: 14,borderRadius: 8,gap: 6 }}><Text style={p.label}>{name}</Text><Text style={p.muted}>{application === 'current' ? 'Áp dụng ngay cho kỳ hiện tại (test)' : `Bắt đầu từ ${effective} · 00:00 giờ Việt Nam`}</Text><Text style={p.muted}>Đơn tối thiểu: {programMoney(configuration.minOrderAmount)} · {rows.length} {monthly ? 'nhóm Top' : 'hạng'}</Text></View><PolicyRewardTable configuration={configuration} kind={kind} /><View style={p.row}><ProgramField label="Thông báo gửi người dùng" value={announcement} onChange={setAnnouncement} multiline hint="Nêu phần thưởng, điều kiện thay đổi và ngày áp dụng." /></View>{source && <><PolicyActionButton icon={Columns2} title={compare ? 'Ẩn so sánh' : 'So sánh với chính sách trước'} onPress={() => setCompare(value => !value)} />{compare && <View style={{ gap: 12 }}><Text style={p.label}>Trước thay đổi · {source.name}</Text><Text style={p.muted}>Hiệu lực {policyPeriodKey(source.effectiveFrom,kind)} · Đơn tối thiểu {programMoney(source.configuration.minOrderAmount)}</Text><PolicyRewardTable configuration={source.configuration} kind={kind} /></View>}</>}<Text style={p.muted}>Xác nhận chỉ áp dụng bảng thưởng, chưa tạo voucher. Sau khi tổng kết kỳ, Admin phải duyệt trao thưởng để cấp mã cho người nhận.</Text></View>}
      {!!error && <Text role="alert" style={p.error}>{error}</Text>}
      <View style={[p.row,{ justifyContent: 'space-between',borderTopWidth: 1,borderColor: colors.border,paddingTop: 12 }]}><View style={p.row}>{step > 0 && <PolicyActionButton icon={ArrowLeft} title="Quay lại" disabled={busy} onPress={() => { setStep(value => value-1); setError(''); }} />}<PolicyActionButton icon={Save} title={busy ? 'Đang lưu…' : 'Lưu nháp & thoát'} disabled={busy} onPress={() => void save(false)} /></View>{step === 2 ? <PolicyActionButton icon={Check} primary label={busy ? 'Đang lưu…' : 'Áp dụng'} title={busy ? 'Đang lưu…' : application === 'current' ? 'Áp dụng ngay để test' : 'Xác nhận áp dụng chính sách'} disabled={busy} onPress={() => void save(true)} /> : <PolicyActionButton icon={step === 0 ? ArrowRight : Eye} primary title={step === 0 ? 'Tiếp tục: phần thưởng' : 'Tiếp tục: xem lại'} disabled={busy} onPress={next} />}</View>
    </ProgramPanel>
    {row !== null && (rows[row] || monthly && row === rows.length) && <PolicyBundleEditor row={rows[row] ?? newTop} onChange={updateRow} onClose={() => setRow(null)} onRemove={monthly && row < rows.length ? () => { setConfiguration(old => ({ ...old,topRewards: old.topRewards.filter((_,i) => i !== row) })); setRow(null); } : undefined} />}
  </View>;
}
