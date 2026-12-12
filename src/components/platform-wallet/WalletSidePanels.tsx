import { Pressable, Text, View } from 'react-native';
import { ArrowUpFromLine, ChevronRight, Landmark, LockKeyhole, TicketPercent, TriangleAlert, Truck, Users, Wallet } from 'lucide-react-native';
import { holdLabels, type PlatformWallet, type WalletHold } from '../../features/platform-wallet';
import { money } from '../../features/dashboard';
import { colors } from '../../theme';
import { WalletCard, amber, green, w, type WalletIcon } from './WalletUI';

const icons: Record<string, WalletIcon> = { VOUCHER: TicketPercent, SHIPPING: Truck, AFFILIATE: Users, WITHDRAW: ArrowUpFromLine, EXPENSE: Wallet };
export function WalletHoldSummary({ holds, total, onView }: { holds: WalletHold[]; total: number; onView: (kind?: string) => void }) {
  return <WalletCard title="Chi tiết tiền tạm giữ" Icon={LockKeyhole}>
    <View style={[w.between, { paddingHorizontal: 14, paddingBottom: 6 }]}><Text style={w.label}>Khoản giữ</Text><Text style={w.label}>Số tiền / tỷ trọng</Text></View>
    {Object.entries(holdLabels).map(([kind, label]) => { const items = holds.filter(h => h.kind === kind), amount = items.reduce((sum, h) => sum + h.amount, 0), Icon = icons[kind] ?? Wallet; return <Pressable key={kind} accessibilityRole="button" accessibilityLabel={`Xem ${label}`} onPress={() => onView(kind)} style={w.tableRow}>
      <Icon size={18} color={colors.primary} /><View style={{ flex: 1, gap: 3 }}><Text style={[w.strong, { fontSize: 11 }]}>{label}</Text><Text style={[w.label, { fontSize: 10 }]}>{items.length} khoản đang giữ</Text></View><View style={{ alignItems: 'flex-end', gap: 3 }}><Text style={[w.strong, { fontSize: 11 }]}>{money(amount)}</Text><Text style={[w.label, { fontSize: 10 }]}>{total > 0 ? (amount / total * 100).toFixed(1) : '0'}%</Text></View><ChevronRight size={13} color={colors.muted} />
    </Pressable>; })}
    <View style={w.totalRow}><Text style={w.strong}>Tổng tiền tạm giữ</Text><Text style={w.strong}>{money(total)}</Text></View>
  </WalletCard>;
}
export function WalletBankPanel({ bank, onManage }: { bank: PlatformWallet['bank']; onManage: () => void }) {
  const configured = !!bank.accountNumber;
  return <WalletCard title="Ngân hàng nhận tiền" Icon={Landmark} action="Quản lý" onAction={onManage}><View style={w.inset}>
    {configured ? <><View style={w.row}><View style={{ width: 28, height: 28, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EFF8F1' }}><Landmark size={16} color={green} /></View><Text style={w.strong}>{bank.bankName}</Text></View>
      {[['Số tài khoản', bank.accountNumber], ['Chủ tài khoản', bank.accountHolder]].map(([label, value]) => <View key={label} style={[w.between, { alignItems: 'flex-start' }]}><Text style={w.label}>{label}</Text><Text selectable style={[w.text, { flex: 1, textAlign: 'right' }]}>{value}</Text></View>)}
      <View style={w.between}><Text style={w.label}>Trạng thái</Text><Text style={[w.label, { color: amber }]}>Đã lưu · chưa xác minh tự động</Text></View>
      <Text style={w.label}>Dùng làm tài khoản nhận khi tạo yêu cầu rút tiền.</Text>
    </> : <View style={{ gap: 10 }}><Text style={w.text}>Chưa có tài khoản ngân hàng</Text><Text style={w.label}>Thiết lập tài khoản nhận tiền để sử dụng chức năng rút tiền.</Text></View>}
  </View></WalletCard>;
}
export function WalletNotices({ notices, onRequests }: { notices: string[]; onRequests: () => void }) {
  return <WalletCard title={`Các việc cần xử lý (${notices.length})`} Icon={TriangleAlert} action="Xem yêu cầu" onAction={onRequests}>
    {notices.length ? notices.map((notice, i) => <View key={notice} style={[w.tableRow, { alignItems: 'flex-start' }]}><View style={{ backgroundColor: colors.primarySoft, padding: 5, borderRadius: 5 }}><TriangleAlert size={14} color={colors.primary} /></View><Text style={[w.text, { flex: 1, fontSize: 11 }]}>{notice}</Text><Text style={[w.badgeText, { color: colors.muted }]}>{String(i + 1).padStart(2, '0')}</Text></View>) : <View style={w.empty}><Text style={[w.strong, { color: green }]}>Không có việc cần xử lý</Text><Text style={w.emptyText}>Các yêu cầu và cảnh báo của ví sẽ xuất hiện tại đây.</Text></View>}
  </WalletCard>;
}
