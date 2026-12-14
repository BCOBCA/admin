import { createElement, useMemo } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { toSVG } from '@bwip-js/generic';
import { StoreDialog } from '../stores/StoreControls';
import { money } from '../../features/dashboard';
import { canCompleteWithdrawal, canRejectWithdrawal, withdrawalConfirmationTime, withdrawalLabels, withdrawalQR, type BankDetails, type Receipt, type UserWithdrawal } from '../../features/user-withdrawals';
import { colors } from '../../theme';

export function WithdrawalAction({ title, onPress, disabled = false, primary = false }: { title: string; onPress: () => void; disabled?: boolean; primary?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ minHeight: 36, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: primary ? colors.primary : '#E9E9F0', backgroundColor: primary ? colors.primary : '#FFFFFF', alignItems: 'center', justifyContent: 'center', opacity: disabled ? .4 : pressed ? .7 : 1 })}><Text style={{ fontSize: 12, fontWeight: '600', color: primary ? '#FFFFFF' : colors.text }}>{title}</Text></Pressable>;
}
export function WithdrawalPayoutDialog(p: { item: UserWithdrawal; bank: BankDetails | null; receipt: Receipt | null; reference: string; busy: boolean; error: string; onReference: (value: string) => void; onUpload: (file: File) => void; onRetry: () => void; onComplete: () => void; onReject: () => void; onClose: () => void }) {
  const qr = p.bank ? withdrawalQR(p.bank, p.item.netAmount, p.item.id) : null;
  const xml = useMemo(() => qr ? toSVG({ bcid: 'qrcode', text: qr, scale: 3, padding: 4 }) : null, [qr]);
  const editable = p.item.status === 'APPROVED' && p.item.canProcessPayout === true;
  const otherOperator = p.item.status === 'APPROVED' && !p.item.canProcessPayout;
  const confirmedAt = p.item.bankConfirmedAt ?? p.receipt?.bankConfirmedAt ?? p.receipt?.uploadedAt;
  return <StoreDialog visible title={editable ? 'Chuyển khoản rút tiền' : 'Chi tiết yêu cầu rút tiền'} maxWidth={540} onClose={() => { if (!p.busy) p.onClose(); }}><View style={{ gap: 14 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><Text style={muted}>#{p.item.id.slice(0, 8).toUpperCase()}</Text><Text style={{ color: colors.primary, fontWeight: '600', fontSize: 12 }}>{withdrawalLabels[p.item.status]}</Text></View>
    <View style={{ padding: 12, backgroundColor: '#FFF4F5', borderRadius: 10, gap: 7 }}><Line label="Số tiền rút" value={money(p.item.amount)} /><Line label="Phí rút tiền" value={money(p.item.feeAmount)} /><Line label="Chuyển cho người dùng" value={money(p.item.netAmount)} strong /></View>
    {p.busy && <ActivityIndicator color={colors.primary} />}
    {!!p.error && <Text accessibilityRole="alert" style={{ ...muted, color: '#C62D41' }}>{p.error}</Text>}
    {otherOperator ? <Text style={muted}>Yêu cầu đang do quản trị viên đã xác nhận phụ trách chuyển khoản. Người khác chỉ theo dõi kết quả để tránh xử lý đồng thời.</Text> : p.bank ? <View style={{ gap: 10 }}>
      {xml ? <View accessibilityRole="image" accessibilityLabel="Mã VietQR chuyển khoản rút tiền" style={{ alignSelf: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#ECECF2', borderRadius: 12, padding: 8 }}><SvgXml xml={xml} width={192} height={192} /></View> : <Text style={muted}>Ngân hàng hoặc định dạng tài khoản chưa hỗ trợ QR. Dùng thông tin thụ hưởng bên dưới để chuyển khoản.</Text>}
      <Line label="Ngân hàng" value={p.bank.bankName} /><Line label="Số tài khoản" value={p.bank.accountNumber} /><Line label="Chủ tài khoản" value={p.bank.accountHolder} />
      {editable && <Text style={muted}>Kiểm tra người nhận trên ứng dụng ngân hàng và chuyển đúng số tiền thực nhận. Quét QR chưa đồng nghĩa đã chuyển thành công.</Text>}
    </View> : <WithdrawalAction title="Tải thông tin tài khoản" disabled={p.busy} onPress={p.onRetry} />}
    {!!p.item.rejectionReason && <View style={{ backgroundColor: '#FFF4F5', borderRadius: 9, padding: 11, gap: 5 }}><Text style={{ ...muted, color: '#BF2D40', fontWeight: '600' }}>Lý do từ chối</Text><Text style={muted}>{p.item.rejectionReason}</Text></View>}
    {p.receipt && <View style={{ gap: 7 }}><Text style={{ ...muted, fontWeight: '600', color: colors.text }}>Ảnh chuyển khoản đã lưu</Text><Image accessibilityLabel="Chứng từ chuyển khoản" source={{ uri: `data:${p.receipt.contentType};base64,${p.receipt.imageBase64}` }} resizeMode="contain" style={{ width: '100%', height: 200, borderRadius: 9, backgroundColor: '#F7F8FB' }} /></View>}
    {editable && <>
      <View style={{ gap: 7 }}><Text style={{ ...muted, color: colors.text, fontWeight: '600' }}>Ảnh hóa đơn chuyển khoản *</Text><Text style={muted}>JPG, PNG hoặc WebP, tối đa 5 MB. Ảnh chỉ được lưu trong hệ thống quản trị.</Text>
        {Platform.OS === 'web' ? createElement('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', disabled: p.busy, 'aria-label': 'Tải ảnh chuyển khoản', onChange: (event: { target: HTMLInputElement }) => {
          const file = event.target.files?.[0]; if (!file) return;
          p.onUpload(file); event.target.value = '';
        }, style: { maxWidth: '100%', padding: 10, border: '1px dashed #EDBFC6', borderRadius: 8, background: '#FFFAFB', fontSize: 12 } }) : <Text style={muted}>Tải ảnh chứng từ trên phiên bản quản trị web.</Text>}
      </View>
      <View style={{ gap: 6 }}><Text style={{ ...muted, fontWeight: '600', color: colors.text }}>Mã giao dịch ngân hàng *</Text><TextInput accessibilityLabel="Mã giao dịch ngân hàng" placeholder="Nhập mã giao dịch chuyển khoản thành công" value={p.reference} onChangeText={p.onReference} editable={!p.busy} maxLength={150} style={{ borderWidth: 1, borderColor: '#E1E4ED', borderRadius: 8, minHeight: 42, paddingHorizontal: 11, color: colors.text, fontSize: 13 }} /></View>
      {!confirmedAt && <Text style={muted}>Thời gian được hệ thống tự ghi khi lưu chứng từ thành công.</Text>}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>{canRejectWithdrawal(p.item) && <WithdrawalAction title="Từ chối yêu cầu" disabled={p.busy} onPress={p.onReject} />}<WithdrawalAction title="Xác nhận hoàn thành" primary disabled={!canCompleteWithdrawal(p.item, p.reference, p.busy)} onPress={p.onComplete} /></View>
    </>}
    {!editable && !!p.item.transactionReference && <Line label="Mã giao dịch" value={p.item.transactionReference} />}
    {!!confirmedAt && <Line label="Hệ thống ghi nhận chứng từ (giờ Việt Nam)" value={withdrawalConfirmationTime(confirmedAt)} />}
  </View></StoreDialog>;
}
const muted = { color: '#7B8294', fontSize: 12, lineHeight: 18 };
function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) { return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><Text style={muted}>{label}</Text><Text selectable style={{ flexShrink: 1, textAlign: 'right', color: strong ? colors.primary : colors.text, fontSize: strong ? 17 : 12, lineHeight: strong ? 24 : 19, fontWeight: '600' }}>{value}</Text></View>; }
