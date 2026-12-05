import { useState } from 'react';
import { Text, View } from 'react-native';
import { awardApprovalRequest, readAwardPreview, type AwardPeriod } from '../../features/referral-awards';
import { referralRewardDisplay } from '../../features/referral-reward-display';
import { programMoney } from '../../features/referral-program';
import type { ManagementGrant } from '../../features/referral-management';
import { api } from '../../services/api';
import { ProgramButton, ProgramState, p, useProgramResource } from '../programs/ProgramUi';
import { StoreDialog } from '../stores/StoreControls';
import { ManagementBadge, ManagementTable, ManagementUser, m, type ManagementColumn } from './ManagementUi';

export function ReferralAwardPreviewDialog({ period,onClose,onApproved }: { period: AwardPeriod; onClose: () => void; onApproved: () => void }) {
  const [attempt,setAttempt] = useState(0),[busy,setBusy] = useState(false),[error,setError] = useState('');
  const source = useProgramResource(`/admin/referral-management/award-preview?periodId=${encodeURIComponent(period.id)}`,readAwardPreview,attempt);
  const preview = source.data;
  const approve = async () => {
    if (!preview || busy) return;
    setError(''); setBusy(true);
    try {
      const request = awardApprovalRequest(preview);
      await api.request('/admin/referral-management/award-approvals','POST',request);
      onApproved();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Không xác nhận được trao thưởng.');
      setAttempt(value => value+1);
    } finally { setBusy(false); }
  };
  const columns: ManagementColumn<ManagementGrant>[] = [
    { key: 'user',label: 'Người nhận',flex: 1.2,render: row => <ManagementUser name={row.displayName} /> },
    { key: 'place',label: 'Vị trí / Rank',flex: .7,render: row => <Text style={m.strong}>{row.periodType === 'ANNUAL_RANK' ? `Rank ${row.rank ?? '—'}` : `Top ${row.position ?? '—'}`}</Text> },
    { key: 'bundle',label: 'Voucher sẽ cấp riêng cho tài khoản',flex: 2.5,render: row => <View style={{ gap: 8 }}>{row.rewards?.length ? row.rewards.map((reward,index) => { const display = referralRewardDisplay(reward); return <View key={index} style={{ gap: 2 }}><Text style={m.strong}>{display.title}</Text><Text style={m.text}>{display.discount}</Text><Text style={m.small}>{display.terms}</Text></View>; }) : <Text style={m.text}>{row.quantity} × {row.name} · {programMoney(row.value)}</Text>}</View> },
    { key: 'value',label: 'Tổng giảm tối đa',flex: 1,render: row => <Text style={m.strong}>{programMoney(row.totalValue ?? row.quantity*row.value)}</Text> },
    { key: 'status',label: 'Trạng thái',flex: 1,render: row => <ManagementBadge status={row.status} label={row.status === 'PENDING' ? 'Đã duyệt · chờ cấp' : undefined} /> },
  ];
  return <StoreDialog visible title="Xem trước trao thưởng" maxWidth={1120} onClose={() => { if (!busy) onClose(); }}><View style={{ gap: 16 }}>
    <Text style={m.heading}>{period.periodType === 'ANNUAL_RANK' ? 'Thưởng Rank năm' : 'Thưởng Top tháng'} {period.month}</Text>
    <Text style={m.text}>Kết quả và phần thưởng của kỳ đã được chốt. Xác nhận dưới đây sẽ cho phép hệ thống cấp voucher riêng cho từng tài khoản trong danh sách.</Text>
    <ProgramState loading={source.loading} error={source.error} retry={() => setAttempt(value => value+1)} />
    {preview && <>
      <View style={[p.row,{ backgroundColor: '#F8F8FA',padding: 12,borderRadius: 6 }]}><Text style={m.strong}>{preview.recipientCount} người nhận · {preview.grantCount} bộ thưởng</Text><Text style={m.strong}>Tổng giảm tối đa: {programMoney(preview.totalValue)}</Text></View>
      <Text style={m.small}>{preview.awaitingApprovalCount} bộ chờ xác nhận · {preview.approvedGrantCount} bộ đã duyệt. Chỉ các bộ đang chờ xác nhận được đưa vào hàng đợi cấp voucher; không cấp trùng phần thưởng đã duyệt.</Text>
      <ManagementTable columns={columns} rows={preview.grants} rowKey={row => row.id} retry={() => setAttempt(value => value+1)} page={1} totalPages={1} onPage={() => {}} minWidth={930} empty="Kỳ này không có phần thưởng đủ điều kiện để cấp." />
    </>}
    {!!error && <Text role="alert" style={p.error}>{error}</Text>}
    <View style={[p.row,{ justifyContent: 'flex-end' }]}><ProgramButton secondary title="Đóng xem trước" disabled={busy} onPress={onClose} /><ProgramButton title={busy ? 'Đang xác nhận…' : 'Xác nhận trao thưởng'} disabled={busy || source.loading || !preview || preview.status !== 'CLOSED' || preview.awaitingApprovalCount < 1 || preview.grantCount < 1} onPress={() => void approve()} /></View>
  </View></StoreDialog>;
}
