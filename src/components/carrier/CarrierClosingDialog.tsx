import { Text, View } from 'react-native';
import { StoreDialog } from '../stores/StoreControls';
import { ValueRow } from '../finance-overview/FinanceOverviewUI';
import { CarrierAction, s } from './CarrierPaymentDialog';
import { carrierMonthLabel } from './CarrierMonthlyBalances';
import type { CarrierMonthly } from '../../features/carrier-reconciliation';

export function CarrierClosingDialog({ data, busy, error, onCancel, onConfirm }: { data: CarrierMonthly; busy: boolean; error: string; onCancel: () => void; onConfirm: () => void }) {
  return <StoreDialog visible title={`Chốt đối soát tháng ${carrierMonthLabel(data.nextCloseMonth!)}`} maxWidth={700} onClose={() => { if (!busy) onCancel(); }}>
    <View style={{ gap: 14 }}>
      <Text style={s.help}>Chốt số dư đến cuối tháng {carrierMonthLabel(data.nextCloseMonth!)}. Nợ cũ chưa thanh toán được chuyển tiếp. Phát sinh tháng {carrierMonthLabel(data.currentMonth)} tiếp tục được theo dõi riêng.</Text>
      {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
      <Text style={s.section}>Tiền thu hộ COD</Text>
      <ValueRow label="Nợ cũ chuyển sang cuối kỳ" value={data.carryCod} onHelp={() => {}} />
      <ValueRow label="Phát sinh / điều chỉnh kỳ chưa chốt" value={data.nextSnapshotCod - data.carryCod} onHelp={() => {}} />
      <ValueRow label="Tổng nợ COD chốt cuối kỳ" value={data.nextSnapshotCod} onHelp={() => {}} />
      <Text style={s.section}>Phí giao hàng</Text>
      <ValueRow label="Nợ phí cũ chuyển sang cuối kỳ" value={data.carryFees} onHelp={() => {}} />
      <ValueRow label="Phí / điều chỉnh kỳ chưa chốt" value={data.nextSnapshotFees - data.carryFees} onHelp={() => {}} />
      <ValueRow label="Tổng nợ phí chốt cuối kỳ" value={data.nextSnapshotFees} onHelp={() => {}} />
      <Text style={s.help}>Các khoản đã nhận/trả từ đầu tháng sau sẽ tiếp tục được trừ khỏi nợ đã chốt. Bản chốt được giữ lại để đối chiếu; điều chỉnh bổ sung đi vào kỳ chưa chốt tiếp theo.</Text>
      <View style={s.actions}><CarrierAction title="Đóng" disabled={busy} onPress={onCancel} /><CarrierAction primary title={busy ? 'Đang chốt…' : 'Xác nhận chốt kỳ GHN'} disabled={busy} onPress={onConfirm} /></View>
    </View>
  </StoreDialog>;
}
