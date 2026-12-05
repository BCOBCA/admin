import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { UserRound } from 'lucide-react-native';
import { colors } from '../../theme';
import { ProgramPager, ProgramState } from '../programs/ProgramUi';
import { referralStatusLabels } from '../../features/referral-management';

export type ManagementColumn<T> = { key: string; label: string; flex?: number; render: (row: T, index: number) => ReactNode };
export function ManagementTable<T>({ columns, rows, rowKey, loading, error, retry, page, totalPages, onPage, minWidth = 1000, empty = 'Chưa có dữ liệu trong kỳ này.' }: { columns: ManagementColumn<T>[]; rows: T[]; rowKey: (row: T) => string; loading?: boolean; error?: string; retry: () => void; page: number; totalPages: number; onPage: (page: number) => void; minWidth?: number; empty?: string }) {
  return <View style={{ gap: 12 }}><ProgramState loading={loading} error={error} empty={!loading && !error && !rows.length ? empty : undefined} retry={retry} />
    {!error && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}><View role="table" style={{ minWidth, flex: 1 }}>
      <View role="row" style={[m.tableRow, m.tableHeader]}>{columns.map(column => <View role="columnheader" key={column.key} style={[m.cell, { flex: column.flex ?? 1 }]}><Text style={m.tableLabel}>{column.label}</Text></View>)}</View>
      {rows.map((row, index) => <View role="row" key={rowKey(row)} style={m.tableRow}>{columns.map(column => <View role="cell" key={column.key} style={[m.cell, { flex: column.flex ?? 1 }]}>{column.render(row, index)}</View>)}</View>)}
    </View></ScrollView>}
    <ProgramPager page={page} totalPages={totalPages} onChange={onPage} />
  </View>;
}
export function ManagementUser({ name, avatar, code }: { name: string; avatar?: string; code?: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 0 }}>{avatar ? <Image source={{ uri: avatar }} style={m.avatar} accessibilityLabel={`Ảnh ${name}`} /> : <View style={[m.avatar, { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }]}><UserRound size={16} color={colors.muted} /></View>}<View style={{ flex: 1, gap: 3 }}><Text style={m.strong}>{name || 'Chưa ghi nhận'}</Text>{!!code && <Text style={m.small}>{code}</Text>}</View></View>;
}
export function ManagementBadge({ status,label }: { status: string; label?: string }) {
  const good = ['ACTIVE', 'QUALIFIED', 'ISSUED'].includes(status); const bad = ['FAILED', 'INVALID', 'CANCELLED'].includes(status);
  return <Text style={[m.badge, { color: good ? '#258340' : bad ? '#B72E35' : '#966600', backgroundColor: good ? '#ECF8EE' : bad ? '#FFF0EF' : '#FFF7E7' }]}>{label ?? referralStatusLabels[status] ?? status}</Text>;
}
export const m = StyleSheet.create({
  panel: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 16, gap: 14, minWidth: 0 },
  heading: { color: colors.text, fontSize: 15, lineHeight: 21, fontWeight: '700' },
  text: { color: colors.text, fontSize: 12, lineHeight: 18 },
  strong: { color: colors.text, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  small: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  link: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  avatar: { width: 32, height: 32, borderRadius: 16 },
  badge: { alignSelf: 'flex-start', fontSize: 11, lineHeight: 16, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  tableRow: { flexDirection: 'row', alignItems: 'stretch', borderBottomWidth: 1, borderBottomColor: colors.border, minHeight: 58 },
  tableHeader: { backgroundColor: '#F8F8FA', minHeight: 38, borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  tableLabel: { fontSize: 11, lineHeight: 16, color: colors.muted, fontWeight: '600' },
  cell: { paddingHorizontal: 10, paddingVertical: 10, justifyContent: 'center', minWidth: 0, gap: 4 },
  filters: { flexDirection: 'row', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 },
});
