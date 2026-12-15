import { Linking, Text, View } from 'react-native';
import { CalendarDays, Coins, FileText, Info, Store, UserRound } from 'lucide-react-native';
import { caseLabels, type CaseRecord, type ComplaintDetail } from '../../features/complaints';
import { money } from '../../features/dashboard';
import { colors } from '../../theme';
import { Action, s, time } from './CaseUI';
import { DetailPanel, detailStyles as d } from './DetailPanel';

export function ComplaintRequest({ record, detail }: { record: CaseRecord; detail?: ComplaintDetail }) {
  const side = detail?.complaint.initiatorSide;
  const facts = [
    ...(record.storeName ? [{ label: 'Cửa hàng', value: record.storeName, Icon: Store }] : []),
    { label: 'Giá trị yêu cầu', value: money(record.amount), Icon: Coins },
    { label: 'Thời gian yêu cầu', value: time(record.createdAt), Icon: CalendarDays },
    ...(side ? [{ label: 'Bên yêu cầu', value: side === 'SHOP' ? 'Shop' : side === 'BUYER' ? 'Người mua' : side, Icon: UserRound }] : []),
  ];
  return <DetailPanel title="Thông tin yêu cầu"><View style={d.facts}>{facts.map(({ label, value, Icon }) => <View key={label} style={d.fact}>
    <Icon size={18} color={colors.muted} aria-hidden /><View style={{ flex: 1, minWidth: 0, gap: 2 }}><Text style={s.small}>{label}</Text><Text selectable style={[s.body, { fontWeight: '700' }]}>{value}</Text></View>
  </View>)}</View>{!!record.reason && <View style={d.notice}><Info size={16} color="#A85B0B" aria-hidden /><Text selectable style={[s.body, { flex: 1, color: '#995006' }]}>{record.reason}</Text></View>}</DetailPanel>;
}

export function ComplaintContent({ detail, onEvidence }: { detail: ComplaintDetail; onEvidence: (url: string) => void }) {
  return <>
    <DetailPanel title="Nội dung khiếu nại"><Text selectable style={s.body}>{detail.complaint.subject}</Text>{!!detail.complaint.resolution && <Text selectable style={s.body}>{detail.complaint.resolution}</Text>}</DetailPanel>
    <DetailPanel title="Lịch sử khiếu nại">{detail.history.length ? detail.history.map((event, index) => <View key={event.id} style={d.event}>
      <View style={d.rail}>{index < detail.history.length - 1 && <View style={d.line} />}<View style={[d.dot, index === 0 && { backgroundColor: colors.primary, borderColor: colors.primary }]} /></View>
      <View style={{ flex: 1, minWidth: 0, gap: 3, paddingBottom: index < detail.history.length - 1 ? 12 : 0 }}>
        <View style={[s.row, { gap: 6 }]}><Text style={[s.body, { fontWeight: '700' }]}>{event.actorName || 'Hệ thống'}</Text>{!!event.action && <Text style={d.eventTag}>{caseLabels[event.action] ?? event.action}</Text>}</View>
        <Text style={s.small}>{time(event.createdAt)}</Text><Text selectable style={s.body}>{event.reason}</Text>
        {!!event.evidence?.length && <View style={s.row}>{event.evidence.map((url, i) => <Action key={url} title={`Xem bằng chứng ${i + 1}`} onPress={() => void Linking.openURL(url)} />)}</View>}
      </View>
    </View>) : <Text style={s.muted}>Chưa có lịch sử khiếu nại.</Text>}</DetailPanel>
    <DetailPanel title="Minh chứng đề xuất">{detail.evidence.length ? <View style={s.row}>{detail.evidence.map((url, i) => <Action key={url} title={`Xem minh chứng ${i + 1}`} onPress={() => onEvidence(url)} />)}</View> : <View style={d.empty}><FileText size={20} color={colors.muted} aria-hidden /><Text style={s.muted}>Chưa có thông tin minh chứng.</Text></View>}</DetailPanel>
  </>;
}
