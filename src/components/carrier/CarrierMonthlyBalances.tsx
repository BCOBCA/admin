import { Text, View } from 'react-native';
import { Truck } from 'lucide-react-native';
import { FinanceCard, ValueRow } from '../finance-overview/FinanceOverviewUI';
import { CarrierAction, s } from './CarrierPaymentDialog';
import { money } from '../../features/dashboard';
import type { CarrierMonthly } from '../../features/carrier-reconciliation';

export const carrierMonthLabel = (month: string) => `${month.slice(5, 7)}/${month.slice(0, 4)}`;

export function CarrierMonthlyBalances({ data, disabled, onClose, onHelp }: { data: CarrierMonthly; disabled: boolean; onClose: () => void; onHelp: (value: string) => void }) {
  return <View style={{ gap: 12 }}>
    <View style={s.between}><View style={{ flex: 1, minWidth: 180, gap: 5 }}><Text style={s.section}>Công nợ GHN hiện tại</Text><Text style={s.help}>{data.closedMonth ? `Đã chốt đến tháng ${carrierMonthLabel(data.closedMonth)}. Nợ chưa thanh toán được chuyển tiếp sang lần chốt sau.` : 'Chưa có kỳ GHN đã chốt. Chốt kỳ trước để bắt đầu ghi nhận thanh toán.'}</Text></View>{data.nextCloseMonth && <CarrierAction title={`Chốt tháng ${carrierMonthLabel(data.nextCloseMonth)}`} disabled={disabled} onPress={onClose} />}</View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {(['cod', 'fee'] as const).map(kind => {
        const cod = kind === 'cod', closed = cod ? data.closedCod : data.closedFees, pending = cod ? data.pendingCod : data.pendingFees;
        return <FinanceCard key={kind} title={cod ? 'COD GHN còn phải chuyển' : 'Phí ship còn phải trả GHN'} Icon={Truck} onHelp={onHelp} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 320, minWidth: 0, gap: 6, borderRadius: 10 }}>
          <Text style={s.help}>Nợ kỳ đã chốt còn lại</Text>
          <Text style={{ fontSize: 24, lineHeight: 32, fontWeight: '700', fontVariant: ['tabular-nums'], color: cod ? '#159558' : '#D82F40' }}>{money(closed)}</Text>
          <ValueRow label="Nợ tại lần chốt gần nhất" value={cod ? data.snapshotCod : data.snapshotFees} onHelp={onHelp} />
          <ValueRow label={cod ? 'Đã nhận / cấn trừ sau mốc chốt' : 'Đã trả / cấn trừ sau mốc chốt'} value={cod ? data.settledCod : data.settledFees} onHelp={onHelp} />
          {!!pending && <ValueRow label="Kỳ trước / điều chỉnh chưa chốt" value={pending} onHelp={onHelp} />}
          <ValueRow label={`Phát sinh tháng ${carrierMonthLabel(data.currentMonth)} chưa chốt`} value={cod ? data.currentCod : data.currentFees} onHelp={onHelp} />
          <ValueRow label="Tổng còn nợ" value={cod ? data.totalCod : data.totalFees} onHelp={onHelp} />
          <Text style={s.help}>Tổng còn nợ = nợ đã chốt còn lại + phát sinh chưa chốt. {cod ? 'Chỉ ghi nhận COD thực thu; tiền tháng này được chốt vào tháng sau.' : 'Chỉ tính phí đã xác nhận và điều chỉnh thực tế; chưa tính phí ước tính. Số âm là khoản GHN cần hoàn lại.'}</Text>
        </FinanceCard>;
      })}
    </View>
    {!!data.closings.length && <FinanceCard title="Các kỳ đã chốt" onHelp={onHelp}>
      <Text style={s.help}>Số dư tại cuối mỗi tháng, đã gồm nợ cũ. Giao dịch từ tháng sau được trừ ở công nợ hiện tại.</Text>
      {data.closings.map(row => <View key={row.month} style={[s.between, { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#EBEDF3' }]}><Text style={s.label}>Tháng {carrierMonthLabel(row.month)}</Text><View style={{ gap: 4 }}><Text style={s.label}>COD: {money(row.codBalance)}</Text><Text style={s.help}>Phí ship: {money(row.feeBalance)}</Text></View></View>)}
    </FinanceCard>}
  </View>;
}
