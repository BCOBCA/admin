import { Platform, Pressable, StyleSheet, Text, View, type KeyDownEvent } from 'react-native';
import { usagePercent, voucherDate, voucherDiscount, voucherIssuer, voucherMoney, voucherProgram, voucherStatusLabels, type ManagedVoucher, type VoucherPagination, type VoucherStatus } from '../../features/vouchers';
import { colors } from '../../theme';
import { StoreSectionPagination } from '../stores/StoreSectionPagination';
import { ui } from '../stores/StoreControls';

const tones = { ACTIVE: ['#E7F8EA','#268A3D'], UPCOMING: ['#FFF4DC','#C78618'], EXPIRED: ['#F0EFF3','#77717F'], EXHAUSTED: ['#F5E9FF','#9944D2'], DISABLED: ['#FFECE9','#D43D36'], REFERRAL_TEMPLATE: ['#EEF3FA','#476488'] };
export function VoucherBadge({ status }: { status: VoucherStatus }) {
  return <View style={[s.badge, { backgroundColor: tones[status][0] }]}><Text style={[s.badgeText, { color: tones[status][1] }]}>{voucherStatusLabels[status]}</Text></View>;
}
export function VoucherUsage({ voucher }: { voucher: ManagedVoucher }) {
  const percent = usagePercent(voucher.usedCount, voucher.usageLimit);
  return <View style={{ gap: 6, minWidth: 0 }}><Text style={s.usageText}>{voucher.usedCount.toLocaleString('vi-VN')} / {voucher.usageLimit === null ? 'Không giới hạn' : voucher.usageLimit.toLocaleString('vi-VN')}</Text>{percent !== null && <View style={s.progressRow}><View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent, text: `Đã sử dụng ${percent}%` }} style={s.track}><View style={[s.fill, { width: `${percent}%` }]} /></View><Text style={s.percent}>{percent}%</Text></View>}</View>;
}
export function VoucherTable({ page, compact, onView, onPage, selected, onToggle, onToggleAll }: { page: VoucherPagination<ManagedVoucher>; compact: boolean; onView: (voucher: ManagedVoucher) => void; onPage: (page: number) => void; selected: Set<string>; onToggle: (id: string) => void; onToggleAll: () => void }) {
  const allSelected = page.items.length > 0 && page.items.every(v => selected.has(v.id));
  const checkbox = (checked: boolean, label: string, action: () => void) => <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }} {...(Platform.OS === 'web' ? { onKeyDown: (event: KeyDownEvent) => { if (event.nativeEvent.key === ' ' || event.nativeEvent.key === 'Spacebar') { event.preventDefault(); event.stopPropagation(); if (!event.nativeEvent.repeat) action(); } } } : {})} onPress={event => { event.stopPropagation(); action(); }} style={s.checkArea}><View style={[s.check, checked && s.checked]}><Text style={s.tick}>{checked ? '✓' : ''}</Text></View></Pressable>;
  return <View>
    {!compact && <View style={s.header}>{checkbox(allSelected, 'Chọn tất cả voucher trên trang', onToggleAll)}{['Mã voucher','Tên chương trình','Đơn vị phát hành','Mức giảm','Đơn tối thiểu','Đã dùng / Giới hạn','Thời gian áp dụng','Trạng thái'].map((label,i) => <Text key={label} numberOfLines={2} style={[s.cell,s.headerText,i===1&&s.program,i===5&&s.usage,i===6&&s.dates]}>{label}</Text>)}</View>}
    {page.items.map(v => <Pressable key={v.id} accessibilityRole="button" accessibilityLabel={`Xem voucher ${v.code}`} onPress={() => onView(v)} style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [s.row, compact && s.card, selected.has(v.id) && s.selected, hovered && s.hovered, pressed && s.pressed]}>
      {compact ? <><View style={s.cardHeading}>{checkbox(selected.has(v.id), `Chọn voucher ${v.code}`, () => onToggle(v.id))}<Text style={[s.code,{ flex: 1 }]}>{v.code}</Text><VoucherBadge status={v.status} /></View><Text numberOfLines={2} style={s.programText}>{voucherProgram(v)}</Text><View style={s.cardFields}>{[['Đơn vị phát hành',voucherIssuer(v)],['Mức giảm',voucherDiscount(v)],['Đơn tối thiểu',voucherMoney(v.minOrderAmount)],['Thời gian áp dụng',`${voucherDate(v.startsAt)} – ${voucherDate(v.expiresAt)}`]].map(([label,value]) => <View key={label} style={s.cardField}><Text style={s.muted}>{label}</Text><Text style={s.body}>{value}</Text></View>)}</View><VoucherUsage voucher={v} /></> : <>
        {checkbox(selected.has(v.id), `Chọn voucher ${v.code}`, () => onToggle(v.id))}
        <Text numberOfLines={2} style={[s.cell,s.code]}>{v.code}</Text>
        <Text numberOfLines={2} style={[s.cell,s.program,s.programText]}>{voucherProgram(v)}</Text>
        <Text numberOfLines={2} style={[s.cell,s.body]}>{voucherIssuer(v)}</Text>
        <View style={s.cell}><Text style={s.body}>{voucherDiscount(v)}</Text>{v.discountType !== 'FIXED' && v.maxDiscount !== null && <Text style={s.muted}>Tối đa {voucherMoney(v.maxDiscount)}</Text>}</View>
        <Text style={[s.cell,s.body]}>{voucherMoney(v.minOrderAmount)}</Text>
        <View style={[s.cell,s.usage]}><VoucherUsage voucher={v} /></View>
        <Text style={[s.cell,s.dates,s.dateText]}>{voucherDate(v.startsAt)} – {voucherDate(v.expiresAt)}</Text>
        <View style={s.cell}><VoucherBadge status={v.status} /></View>
      </>}
    </Pressable>)}
    {!page.items.length && <View style={ui.empty}><Text style={s.emptyTitle}>Không tìm thấy voucher</Text><Text style={ui.muted}>Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.</Text></View>}
    <View style={s.footer}><StoreSectionPagination page={page} onPage={onPage} /></View>
  </View>;
}
const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F7FA', minHeight: 44, borderBottomWidth: 1, borderBottomColor: colors.border }, cell: { flex: 1, minWidth: 0, paddingHorizontal: 7 }, program: { flex: 1.4 }, usage: { flex: 1.55 }, dates: { flex: 1.5 }, headerText: { fontSize: 10, lineHeight: 15, color: '#675B71', fontWeight: '600' }, row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0ECF3' }, selected: { backgroundColor: '#FFF7F6' }, hovered: { backgroundColor: '#FFF9F8' }, pressed: { backgroundColor: colors.primarySoft }, code: { fontSize: 11, color: colors.primary, fontWeight: '700', lineHeight: 17 }, programText: { fontSize: 11, lineHeight: 18, color: '#3D3348', fontWeight: '500' }, body: { fontSize: 10, lineHeight: 17, color: '#52465E' }, muted: { fontSize: 9, lineHeight: 15, color: '#95879F' }, dateText: { fontSize: 9, lineHeight: 16, color: '#6C5E78' }, badge: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5, alignSelf: 'flex-start' }, badgeText: { fontSize: 9, lineHeight: 14, fontWeight: '600' }, usageText: { fontSize: 10, color: '#554960', fontWeight: '600', lineHeight: 16 }, progressRow: { flexDirection: 'row', alignItems: 'center', gap: 5 }, track: { flex: 1, height: 5, backgroundColor: '#EEEBF1', borderRadius: 4, overflow: 'hidden' }, fill: { height: '100%', backgroundColor: colors.primary, borderRadius: 4 }, percent: { fontSize: 8, color: '#978B9F', minWidth: 26, textAlign: 'right' }, checkArea: { width: 29, minHeight: 34, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, check: { width: 13, height: 13, borderRadius: 3, borderWidth: 1, borderColor: '#D4CBDD', alignItems: 'center', justifyContent: 'center' }, checked: { backgroundColor: colors.primary, borderColor: colors.primary }, tick: { fontSize: 10, color: '#FFF' }, footer: { padding: 16, paddingTop: 2 }, emptyTitle: { fontSize: 14, color: colors.text, fontWeight: '600' }, card: { flexDirection: 'column', alignItems: 'stretch', padding: 14, gap: 12 }, cardHeading: { flexDirection: 'row', alignItems: 'center', gap: 6 }, cardFields: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, cardField: { flexBasis: '45%', flexGrow: 1, minWidth: 0, gap: 4 },
});
