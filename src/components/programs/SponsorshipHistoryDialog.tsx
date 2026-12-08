import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CalendarDays, ChevronDown, Search } from 'lucide-react-native';
import { StoreSelect } from '../stores/StoreControls';
import { ProgramButton, ProgramPager, ProgramState, useProgramResource } from './ProgramUi';
import { SponsorshipDialog } from './SponsorshipDialog';
import { affiliatePercent, readAffiliatePage, sponsorshipHistoryPath, type Sponsorship } from '../../features/affiliate-management';
import { programMoney } from '../../features/referral-program';
import { colors } from '../../theme';

const readHistory = (value: unknown) => readAffiliatePage<Sponsorship>(value);
const statusLabels: Record<string, string> = { DRAFT: 'Bản nháp', ACTIVE: 'Đang áp dụng', SCHEDULED: 'Chờ bắt đầu', PAUSED: 'Tạm dừng', EXHAUSTED: 'Hết ngân sách', ENDED: 'Đã kết thúc' };
const scopeLabels: Record<string, string> = { ALL: 'Toàn sàn', CATEGORY: 'Danh mục', STORE: 'Cửa hàng', PRODUCT: 'Sản phẩm' };
function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
}
export function SponsorshipHistoryDialog({ onClose }: { onClose: () => void }) {
  const [search, setSearch] = useState(''), [status, setStatus] = useState(''), [page, setPage] = useState(1), [revision, setRevision] = useState(0), [expanded, setExpanded] = useState<string | null>(null);
  const history = useProgramResource(sponsorshipHistoryPath(page, search, status), readHistory, revision);
  const items = history.data?.items ?? [];
  const total = history.data?.totalItems ?? 0;
  return <SponsorshipDialog history title="Lịch sử tài trợ Affiliate" subtitle="Các chương trình đã tạo và thời gian áp dụng theo giờ Việt Nam." onClose={onClose} contentKey={`${page}/${status}`} footer={<>
    <View style={{ flex: 1, minWidth: 200 }}><ProgramPager page={page} totalPages={history.data?.totalPages ?? 0} onChange={value => { setPage(value); setExpanded(null); }} /></View>
    <ProgramButton secondary title="Đóng" onPress={onClose} />
  </>}>
    <View style={s.filters}>
      <View style={s.search}><Search size={16} color={colors.muted} /><TextInput accessibilityLabel="Tìm chương trình tài trợ" placeholder="Tìm tên chương trình..." placeholderTextColor={colors.muted} value={search} onChangeText={value => { setSearch(value); setPage(1); setExpanded(null); }} style={s.searchInput} /></View>
      <StoreSelect label="Trạng thái" value={status} options={[{ key: '', label: 'Tất cả' }, ...Object.entries(statusLabels).map(([key, label]) => ({ key, label }))]} onChange={value => { setStatus(value); setPage(1); setExpanded(null); }} />
    </View>
    <ProgramState loading={history.loading} error={history.error} empty={!history.loading && !history.error && !items.length ? 'Chưa có chương trình tài trợ phù hợp.' : undefined} retry={() => setRevision(value => value + 1)} />
    {!history.loading && !history.error && <Text style={s.caption}>{total ? `Hiển thị ${(page - 1) * 20 + 1}–${Math.min((page - 1) * 20 + items.length, total)} / ${total} chương trình` : '0 chương trình'}</Text>}
    {items.map(program => <View key={program.id} style={s.card}>
      <View style={s.row}>
        <View style={{ flex: 1, minWidth: 160, gap: 5 }}><Text style={s.name}>{program.name}</Text><Text style={s.caption}>{scopeLabels[program.scope] ?? program.scope}{program.scope === 'ALL' ? '' : ` · ${program.targetIds.length} đối tượng`}</Text></View>
        <View style={[s.status, { backgroundColor: program.status === 'ACTIVE' ? '#EAF7EE' : '#F1F3F6' }]}><Text style={[s.statusText, { color: program.status === 'ACTIVE' ? '#24763E' : colors.muted }]}>{statusLabels[program.status] ?? program.status}</Text></View>
        <View style={s.rate}><Text style={s.rateText}>+{affiliatePercent(program.rate)}</Text></View>
      </View>
      <View style={[s.row, { gap: 6 }]}><CalendarDays size={14} color={colors.muted} /><Text style={[s.caption, { flexShrink: 1 }]}>{dateLabel(program.startsAt)} → {dateLabel(program.endsAt)}</Text></View>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <View style={{ gap: 3 }}><Text style={s.caption}>Ngân sách</Text><Text style={s.value}>{programMoney(program.budget)}</Text></View>
        <View style={{ gap: 3 }}><Text style={s.caption}>Còn lại</Text><Text style={s.value}>{programMoney(program.remainingAmount)}</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Chi tiết tài trợ: ${program.name}`} accessibilityState={{ expanded: expanded === program.id }} onPress={() => setExpanded(value => value === program.id ? null : program.id)} style={s.detailsButton}><Text style={s.detailsLabel}>{expanded === program.id ? 'Thu gọn' : 'Chi tiết'}</Text><ChevronDown size={14} color={colors.primary} style={expanded === program.id ? { transform: [{ rotate: '180deg' }] } : undefined} /></Pressable>
      </View>
      {expanded === program.id && <View style={s.details}>
        {!!program.description && <Text style={s.description}>{program.description}</Text>}
        <View style={s.row}>{[
          ['Đã cam kết', programMoney(program.committedAmount)], ['Đã quyết toán', programMoney(program.settledAmount)], ['Đã giải phóng', programMoney(program.releasedAmount)],
          ['Tối đa mỗi đơn', program.perOrderCap === null ? 'Không giới hạn' : programMoney(program.perOrderCap)], ['Độ ưu tiên', String(program.priority)],
        ].map(([label, value]) => <View key={label} style={{ flexGrow: 1, flexBasis: 160, gap: 3 }}><Text style={s.caption}>{label}</Text><Text style={s.value}>{value}</Text></View>)}</View>
      </View>}
    </View>)}
  </SponsorshipDialog>;
}
const s = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }, search: { flex: 1, minWidth: 180, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 11, borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.surface, minHeight: 42 }, searchInput: { flex: 1, minWidth: 0, fontSize: 12, color: colors.text, paddingVertical: 10 },
  caption: { fontSize: 11, lineHeight: 17, color: colors.muted }, card: { padding: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 12, gap: 12, backgroundColor: colors.surface }, row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }, name: { fontSize: 13, lineHeight: 19, fontWeight: '700', color: colors.text },
  status: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5 }, statusText: { fontSize: 10, lineHeight: 14, fontWeight: '600' }, rate: { paddingHorizontal: 9, paddingVertical: 5, backgroundColor: colors.primarySoft, borderRadius: 6 }, rateText: { fontSize: 12, fontWeight: '700', color: colors.primary }, value: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: colors.text },
  detailsButton: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 32, paddingHorizontal: 8 }, detailsLabel: { color: colors.primary, fontSize: 11, fontWeight: '600' }, details: { gap: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }, description: { fontSize: 12, lineHeight: 19, color: colors.text },
});
