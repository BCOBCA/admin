import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ban } from 'lucide-react-native';
import { readVoucherDetail, voucherDate, voucherDiscount, voucherIssuer, voucherMoney } from '../../features/vouchers';
import { useVoucherRequest } from '../../features/useVouchers';
import { orderTime } from '../../features/storeOrders';
import { api } from '../../services/api';
import { colors } from '../../theme';
import { ResourceField, ResourceLayout, ResourcePanel, resourceStyles as r } from '../stores/StoreResourceLayout';
import { StoreDialog, ui } from '../stores/StoreControls';
import { StoreSectionPagination } from '../stores/StoreSectionPagination';
import { VoucherBadge, VoucherUsage } from './VoucherTable';

const actions: Record<string,string> = { CREATE: 'Tạo voucher', UPDATE: 'Cập nhật voucher', CREATE_SELLER_VOUCHER: 'Shop tạo voucher', UPDATE_SELLER_VOUCHER: 'Shop cập nhật voucher', SELLER_DISABLE_VOUCHER: 'Shop kết thúc voucher', ADMIN_DISABLE_VOUCHER: 'Admin vô hiệu hóa voucher' };
export function VoucherDetailView({ id, onBack, onMutated }: { id: string; onBack: () => void; onMutated: () => void }) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const state = useVoucherRequest(`/admin/vouchers/${id}?page=${page}`, readVoucherDetail, revision);
  const data = state.data;
  const v = data?.voucher;
  const refresh = () => setRevision(value => value+1);
  const disable = async () => {
    if (saving) return;
    if (!reason.trim() || reason.trim().length > 1000) { setError('Nhập lý do vô hiệu hóa, tối đa 1.000 ký tự.'); return; }
    setSaving(true); setError('');
    try { await api.request(`/admin/vouchers/${id}/disable`, 'POST', { reason: reason.trim() }); setConfirm(false); refresh(); onMutated(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không vô hiệu hóa được voucher.'); }
    finally { setSaving(false); }
  };
  return <>
    <ResourceLayout readOnly={false} title={v ? `Voucher ${v.code}` : 'Chi tiết voucher'} subtitle={v ? voucherIssuer(v) : undefined} onSubtitlePress={v?.storeId ? () => router.push({ pathname: '/stores', params: { storeId: v.storeId! } }) : undefined} onBack={onBack} backLabel="Quay lại danh sách voucher" loading={state.busy} error={state.error} status={0} retry={refresh}>
      {v && data && <>
        {v.status === 'REFERRAL_TEMPLATE' && <ResourcePanel><Text style={r.body}>Đây là mẫu thưởng riêng, không phải voucher người dùng có thể lấy hoặc sử dụng. Khi trao thưởng, hệ thống tạo mã voucher hoạt động riêng cho người nhận; hạn dùng tính từ ngày cấp.</Text></ResourcePanel>}
        <ResourcePanel><View style={s.heading}><VoucherBadge status={v.status} />{(v.status === 'ACTIVE' || v.status === 'UPCOMING') && <Pressable accessibilityRole="button" onPress={() => { setError(''); setConfirm(true); }} style={s.disable}><Ban size={14} color={colors.primary} /><Text style={s.disableText}>Vô hiệu hóa</Text></Pressable>}</View><Text style={s.discount}>{voucherDiscount(v)}</Text><Text selectable style={r.body}>{v.description || 'Chưa có mô tả chương trình.'}</Text><VoucherFacts items={[{ label: 'Đơn vị phát hành', value: voucherIssuer(v) }, { label: 'Đơn tối thiểu', value: voucherMoney(v.minOrderAmount) }, { label: 'Giảm tối đa', value: v.maxDiscount === null ? 'Không giới hạn' : voucherMoney(v.maxDiscount) }, { label: 'Giới hạn mỗi người', value: `${v.perUserLimit} lượt` }]} /><VoucherFacts items={[{ label: 'Bắt đầu', value: orderTime(v.startsAt) }, { label: 'Kết thúc', value: orderTime(v.expiresAt) }, { label: 'Đã nhận', value: `${v.claimedCount.toLocaleString('vi-VN')} lượt` }]} /><View style={{ maxWidth: 400 }}><VoucherUsage voucher={v} /></View>{!!v.disabledReason && <Text style={ui.error}>Lý do vô hiệu hóa: {v.disabledReason}</Text>}</ResourcePanel>
        <ResourcePanel title="Phạm vi áp dụng"><Text style={r.body}>{v.productIds.length ? `Áp dụng cho ${v.productIds.length} sản phẩm được chỉ định.` : v.storeId ? 'Voucher của shop; áp dụng khi đáp ứng điều kiện chương trình.' : 'Voucher của sàn; áp dụng khi đáp ứng điều kiện chương trình.'}</Text>{v.productIds.map(productId => <Text key={productId} selectable style={ui.muted}>ID sản phẩm: {productId}</Text>)}</ResourcePanel>
        <ResourcePanel title="Lịch sử sử dụng">{data.usages.items.length ? data.usages.items.map(usage => <View key={usage.id} style={s.historyRow}><View style={{ flex: 1, gap: 4 }}><Text selectable style={r.body}>Đơn: {usage.orderId}</Text><Text style={ui.muted}>{orderTime(usage.createdAt)} · {usage.status === 'APPLIED' ? 'Đã áp dụng' : usage.status === 'REVERSED' || usage.status === 'RELEASED' ? 'Đã hoàn lượt' : usage.status}</Text></View><Text style={r.strong}>{voucherMoney(usage.discountAmount)}</Text></View>) : <Text style={ui.muted}>Chưa có lượt sử dụng.</Text>}<StoreSectionPagination page={data.usages} onPage={setPage} /></ResourcePanel>
        <ResourcePanel title="Lịch sử quản trị">{data.actions.length ? data.actions.map((action,index) => <View key={`${action.createdAt}/${index}`} style={s.historyRow}><View style={{ flex: 1, gap: 4 }}><Text style={r.body}>{actions[action.action] || 'Cập nhật voucher'}</Text>{!!action.reason && <Text selectable style={ui.muted}>{action.reason}</Text>}</View><Text style={ui.muted}>{voucherDate(action.createdAt)}</Text></View>) : <Text style={ui.muted}>Chưa có lịch sử thao tác.</Text>}</ResourcePanel>
      </>}
    </ResourceLayout>
    <StoreDialog visible={confirm} title="Vô hiệu hóa voucher" onClose={() => { if (!saving) setConfirm(false); }}><View style={{ gap: 14 }}><Text style={ui.bodyText}>Voucher sẽ ngừng áp dụng cho lượt sử dụng mới. Lịch sử các lượt đã sử dụng được giữ lại.</Text><TextInput accessibilityLabel="Lý do vô hiệu hóa voucher" value={reason} onChangeText={setReason} multiline editable={!saving} maxLength={1000} placeholder="Nhập lý do vô hiệu hóa…" style={s.reason} />{!!error && <Text role="alert" style={ui.error}>{error}</Text>}<View style={s.footer}><Pressable accessibilityRole="button" disabled={saving} onPress={() => setConfirm(false)} style={ui.secondary}><Text style={ui.bodyText}>Hủy</Text></Pressable><Pressable accessibilityRole="button" disabled={saving} onPress={() => void disable()} style={[ui.primary,{ backgroundColor: colors.primary }]}>{saving && <ActivityIndicator size="small" color="#FFF" />}<Text style={ui.primaryText}>{saving ? 'Đang xử lý…' : 'Xác nhận vô hiệu hóa'}</Text></Pressable></View></View></StoreDialog>
  </>;
}
function VoucherFacts({ items }: { items: { label: string; value: string }[] }) {
  return <View style={s.facts}>{items.map(item => <View key={item.label} style={s.fact}><ResourceField label={item.label} value={item.value} /></View>)}</View>;
}
const s = StyleSheet.create({ facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 32, rowGap: 24, paddingVertical: 8 }, fact: { flexBasis: 160, flexGrow: 1, flexShrink: 1, minWidth: 0 }, heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, disable: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 9, borderRadius: 6, borderWidth: 1, borderColor: '#F4DAD6', backgroundColor: '#FFF6F5' }, disableText: { fontSize: 11, color: colors.primary, fontWeight: '600' }, discount: { fontSize: 24, fontWeight: '700', color: colors.primary }, historyRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1ECF4' }, reason: { minHeight: 110, padding: 12, borderWidth: 1, borderColor: '#E5DCEB', borderRadius: 7, fontSize: 12, color: colors.text, textAlignVertical: 'top' }, footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10 } });
