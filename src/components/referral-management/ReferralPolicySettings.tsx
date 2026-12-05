import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronDown, ChevronRight, Eye, FilePlus2, Gift, Pencil, Plus, Trash2, Trophy, X } from 'lucide-react-native';
import { referralDate, referralStatusLabels, type ReferralPolicies, type ReferralPolicy } from '../../features/referral-management';
import type { PolicyKind } from '../../features/referral-policy-editor';
import { programMoney } from '../../features/referral-program';
import { api } from '../../services/api';
import { colors } from '../../theme';
import { ProgramPanel, p } from '../programs/ProgramUi';
import { StoreDialog } from '../stores/StoreControls';
import { PolicyRewardTable } from './PolicyRewardTable';
import { ReferralPolicyEditor } from './ReferralPolicyEditor';
import { PolicyActionButton } from './PolicyActionButton';

const policyTypes = [{ key: 'MONTHLY_TOP', title: 'Top 50 hàng tháng', description: 'Thưởng theo vị trí trong tháng', icon: Trophy }, { key: 'ANNUAL_RANK', title: 'Rank cuối năm', description: 'Thưởng theo hạng tích lũy trong năm', icon: Gift }] as const;

export function ReferralPolicySettings({ policies, onChanged }: { policies: ReferralPolicies; onChanged: () => void }) {
  const [kind, setKind] = useState<PolicyKind>(policies.activeAnnual ? 'MONTHLY_TOP' : 'ANNUAL_RANK');
  const [editor, setEditor] = useState<{ source: ReferralPolicy | null; kind: PolicyKind } | null>(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState('');
  const [viewing, setViewing] = useState<ReferralPolicy | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false), [conditionsOpen, setConditionsOpen] = useState(false);
  const active = kind === 'MONTHLY_TOP' ? policies.activeMonthly : policies.activeAnnual;
  const title = kind === 'MONTHLY_TOP' ? 'Top 50 hàng tháng' : 'Rank cuối năm';
  const versions = [...new Map([...policies.scheduled, ...policies.history].map(policy => [policy.id, policy])).values()].filter(policy => policy.periodType === kind);
  const scheduled = policies.scheduled.filter(policy => policy.periodType === kind);
  const drafts = versions.filter(policy => policy.status === 'DRAFT');
  const history = versions.filter(policy => policy.status !== 'DRAFT' && policy.status !== 'SCHEDULED' && policy.id !== active?.id);
  const cancel = async (policy: ReferralPolicy) => {
    setBusy(policy.id); setError('');
    try { await api.request(`/admin/referral-management/policies/${policy.id}/cancellation`, 'POST', { expectedRevision: policy.revision }); onChanged(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Không hủy được chính sách.'); }
    finally { setBusy(''); }
  };
  const createPresets = async () => {
    setBusy('presets'); setError('');
    try {
      const result = await api.request('/admin/referral-management/policies/presets', 'POST');
      if (!Array.isArray(result) || result.length !== 2 || !result.every(policy => policy && typeof policy.id === 'string' && policy.status === 'DRAFT')) throw new Error('Chưa nhận được đủ hai bản nháp. Vui lòng tải lại trang chính sách.');
      onChanged();
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Không tạo được bộ thưởng mẫu.'); }
    finally { setBusy(''); }
  };
  if (editor) return <ReferralPolicyEditor key={`${editor.source?.id ?? 'new'}-${editor.kind}`} source={editor.source} kind={editor.kind} onSaved={() => { setEditor(null); onChanged(); }} onClose={() => setEditor(null)} />;
  return <View style={{ gap: 12 }}>
    <View style={[p.row, { justifyContent: 'space-between' }]}><View style={{ flex: 1, minWidth: 220, gap: 4 }}><Text style={[p.heading, { fontSize: 14, lineHeight: 20 }]}>Thiết lập phần thưởng</Text><Text style={p.muted}>Chọn loại thưởng để xem hoặc thay đổi chính sách.</Text></View><PolicyActionButton icon={FilePlus2} title={busy === 'presets' ? 'Đang tạo bảng nháp…' : 'Tạo sẵn bảng tháng & năm'} disabled={!!busy} onPress={() => void createPresets()} /></View>
    <Text style={p.muted}>Tạo hai bảng nháp theo thưởng chuẩn, chưa tạo voucher. Áp dụng chính sách năm trước, Top tháng sau.</Text>
    <View style={[p.row, { alignItems: 'stretch' }]}>{policyTypes.map(type => {
      const selected = kind === type.key;
      const policy = type.key === 'MONTHLY_TOP' ? policies.activeMonthly : policies.activeAnnual;
      const Icon = type.icon;
      return <Pressable key={type.key} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityHint={type.description} onPress={() => { setKind(type.key); setHistoryOpen(false); setError(''); }} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 160, minWidth: 0, padding: 10, gap: 4, backgroundColor: selected ? colors.primarySoft : colors.surface, borderWidth: 1, borderColor: selected ? colors.primary : colors.border, borderRadius: 8 }}>
        <View style={[p.row, { gap: 8 }]}><Icon size={16} color={selected ? colors.primary : colors.muted} /><Text style={[p.label, { fontSize: 13, lineHeight: 18, flex: 1 }]}>{type.title}</Text></View>
        <Text style={[p.label, { fontSize: 11, lineHeight: 16, color: selected ? colors.primary : colors.muted }]}>{policy ? type.key === 'MONTHLY_TOP' && !policies.activeAnnual ? 'Chờ chính sách năm để chạy' : `Đang áp dụng · Phiên bản ${policy.version}` : 'Chưa thiết lập'}</Text>
      </Pressable>;
    })}</View>
    {!policies.activeAnnual && <View style={{ padding: 14, gap: 10, borderRadius: 8, backgroundColor: colors.primarySoft }}><Text style={p.label}>{policies.activeMonthly ? 'Top tháng chưa thể chạy: thiếu chính sách năm' : 'Bắt đầu với Rank cuối năm'}</Text><Text style={p.muted}>Chính sách năm xác định điều kiện ghi nhận lượt hợp lệ. Top tháng chỉ bắt đầu ghi nhận và hiển thị bảng thưởng chính thức khi chính sách năm tương ứng có hiệu lực.</Text><View style={p.row}><PolicyActionButton icon={Plus} primary label="Thiết lập chính sách năm" title="Thiết lập chính sách năm" onPress={() => setEditor({ source: null, kind: 'ANNUAL_RANK' })} /></View></View>}
    <ProgramPanel compact>
      <View style={[p.row, { justifyContent: 'space-between' }]}><View style={{ flex: 1, minWidth: 200, gap: 4 }}><Text style={[p.heading, { fontSize: 14, lineHeight: 20 }]}>{title}</Text><Text style={p.muted}>{active ? `${active.name} · Phiên bản ${active.version}` : 'Chưa có chính sách đang áp dụng'}</Text></View><PolicyActionButton icon={active ? Pencil : Plus} primary title={active ? 'Tạo bản cập nhật' : 'Thiết lập phần thưởng'} onPress={() => setEditor({ source: active, kind })} /></View>
      {active ? <><View style={[p.row, { paddingVertical: 8, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border, gap: 16 }]}><View style={{ gap: 3 }}><Text style={p.muted}>Ngày bắt đầu áp dụng</Text><Text style={p.label}>{referralDate(active.effectiveFrom)}</Text></View><View style={{ gap: 3 }}><Text style={p.muted}>Giá trị đơn để tính lượt hợp lệ</Text><Text style={p.label}>{active.configuration.minOrderAmount ? `Từ ${programMoney(active.configuration.minOrderAmount)}` : 'Không yêu cầu giá trị tối thiểu'}</Text></View></View><PolicyRewardTable configuration={active.configuration} kind={kind} /><Text style={p.muted}>Hệ thống tổng kết khi kết thúc kỳ. Admin xem và duyệt trao thưởng trước khi tạo mã voucher. Kỳ đã chốt giữ nguyên kết quả.</Text></> : <View style={{ paddingVertical: 24, gap: 8, alignItems: 'center' }}><Gift size={28} color={colors.muted} /><Text style={p.label}>Chưa cấu hình phần thưởng {kind === 'MONTHLY_TOP' ? 'tháng' : 'năm'}</Text><Text style={[p.muted, { textAlign: 'center', maxWidth: 440 }]}>Chọn “Thiết lập phần thưởng”, nhập phần thưởng cho từng {kind === 'MONTHLY_TOP' ? 'nhóm Top' : 'hạng'} và chọn thời điểm áp dụng.</Text></View>}
    </ProgramPanel>
    {!!error && <Text role="alert" style={p.error}>{error}</Text>}
    {scheduled.length > 0 && <ProgramPanel compact title="Thay đổi đã lên lịch">{scheduled.map(policy => <View key={policy.id} style={p.line}><PolicyDescription policy={policy} />{!!policy.announcement && <Text style={p.muted}>{policy.announcement}</Text>}<View style={p.row}><PolicyActionButton icon={Eye} title="Xem phần thưởng" onPress={() => setViewing(policy)} /><PolicyActionButton icon={X} danger title={busy === policy.id ? 'Đang hủy…' : 'Hủy lịch áp dụng'} disabled={!!busy} onPress={() => void cancel(policy)} /></View></View>)}</ProgramPanel>}
    {drafts.length > 0 && <ProgramPanel compact title={`Bản nháp (${drafts.length})`}>{drafts.map(policy => <View key={policy.id} style={p.line}><PolicyDescription policy={policy} /><View style={p.row}><PolicyActionButton icon={Pencil} title="Tiếp tục chỉnh sửa" onPress={() => setEditor({ source: policy, kind })} /><PolicyActionButton icon={Trash2} danger title="Hủy bản nháp" disabled={!!busy} onPress={() => void cancel(policy)} /></View></View>)}</ProgramPanel>}
    <ProgramPanel compact><Disclosure title={`Lịch sử chính sách ${kind === 'MONTHLY_TOP' ? 'tháng' : 'năm'} (${history.length})`} open={historyOpen} onToggle={() => setHistoryOpen(value => !value)} />{historyOpen && (history.length ? history.map(policy => <View key={policy.id} style={p.line}><PolicyDescription policy={policy} /><View style={p.row}><Text style={[p.muted, { flex: 1 }]}>{policy.announcement || 'Không có ghi chú thay đổi.'}</Text><PolicyActionButton icon={Eye} title="Xem chi tiết" onPress={() => setViewing(policy)} /></View></View>) : <Text style={p.muted}>Chưa có phiên bản cũ.</Text>)}
      <View style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 8 }}><Disclosure title="Khi nào lượt giới thiệu được tính hợp lệ?" open={conditionsOpen} onToggle={() => setConditionsOpen(value => !value)} /></View>{conditionsOpen && <View style={{ gap: 8 }}><Text style={p.muted}>1. Người mới đăng ký qua mã hoặc liên kết giới thiệu.</Text><Text style={p.muted}>2. Có đơn hàng đáp ứng giá trị tối thiểu, giao thành công và hết 7 ngày bảo vệ.</Text><Text style={p.muted}>3. Không còn khiếu nại, hoàn trả hoặc tranh chấp chưa giải quyết; đáp ứng kiểm tra chống gian lận.</Text><Text style={p.muted}>Mỗi người chỉ tính một lượt, ghi nhận vào kỳ tại thời điểm đủ điều kiện. Trùng IP hoặc thiết bị là dấu hiệu cần kiểm tra, không tự động kết luận gian lận. Đơn hủy hoặc hoàn toàn bộ được xét tiếp qua đơn thành công sau đó.</Text></View>}
    </ProgramPanel>
    {viewing && <StoreDialog visible title="Chi tiết phiên bản chính sách" maxWidth={1100} onClose={() => setViewing(null)}><View style={{ gap: 16 }}><PolicyDescription policy={viewing} /><Text style={p.muted}>{viewing.announcement}</Text><PolicyRewardTable configuration={viewing.configuration} kind={viewing.periodType} /></View></StoreDialog>}
  </View>;
}
function Disclosure({ title, open, onToggle }: { title: string; open: boolean; onToggle: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={[p.row, { minHeight: 34, justifyContent: 'space-between', flexWrap: 'nowrap' }]}><Text style={[p.label, { flex: 1 }]}>{title}</Text>{open ? <ChevronDown size={18} color={colors.muted} /> : <ChevronRight size={18} color={colors.muted} />}</Pressable>;
}
function PolicyDescription({ policy }: { policy: ReferralPolicy }) {
  return <View style={{ gap: 4, flexShrink: 1 }}><Text style={p.label}>{policy.name} · Phiên bản {policy.version}</Text><Text style={p.muted}>{referralStatusLabels[policy.status] || policy.status} · Áp dụng từ {referralDate(policy.effectiveFrom)}</Text></View>;
}
