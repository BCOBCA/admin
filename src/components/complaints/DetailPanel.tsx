import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme';
import { s } from './CaseUI';

export function DetailPanel({ title, children }: { title: string; children: ReactNode }) {
  return <View style={detailStyles.panel}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{title === 'Kết quả xử lý' && <View style={{ width: 4, height: 20, borderRadius: 1, backgroundColor: colors.primary }} />}<Text role="heading" aria-level={2} style={s.panelTitle}>{title}</Text></View>{children}</View>;
}

export const detailStyles = StyleSheet.create({
  panel: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 7, padding: 12, gap: 8, minWidth: 0, boxShadow: '0 2px 5px #24242B05' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingVertical: 4 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 8, flexGrow: 1, flexBasis: 130, minWidth: 0 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 5, backgroundColor: '#FFF4DF', padding: 8 },
  event: { flexDirection: 'row', gap: 10 },
  rail: { width: 16, alignItems: 'center' },
  line: { position: 'absolute', width: 1, top: 10, bottom: -8, backgroundColor: '#DADBE1' },
  dot: { width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: '#CED0DA', backgroundColor: colors.background, marginTop: 5 },
  eventTag: { fontSize: 9, lineHeight: 14, color: colors.text, backgroundColor: '#EEEFF2', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, flexShrink: 1 },
  empty: { padding: 10, alignItems: 'center', gap: 3, backgroundColor: '#F8F8FA', borderWidth: 1, borderColor: colors.border, borderRadius: 6 },
});
