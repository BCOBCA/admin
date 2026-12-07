import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '../../services/api';
import { colors } from '../../theme';

export function useProgramResource<T>(path: string | null, decode: (value: unknown) => T, revision = 0) {
  const key = `${path}/${revision}`;
  const [state,setState] = useState<{ key: string; data?: T; error?: string }>();
  useEffect(() => {
    if (!path) return;
    let active = true;
    void api.request(path).then(decode).then(data => { if (active) setState({ key,data }); }).catch(error => { if (active) setState({ key,error: error instanceof Error ? error.message : 'Không tải được dữ liệu.' }); });
    return () => { active = false; };
  },[path,key,decode]);
  const current = state?.key === key ? state : undefined;
  return { data: current?.data, error: current?.error, loading: !!path && !current };
}
export function ProgramPage({ title,subtitle,action,children,showsVerticalScrollIndicator=true }: { title: string; subtitle: string; action?: ReactNode; children: ReactNode; showsVerticalScrollIndicator?: boolean }) {
  return <ScrollView showsVerticalScrollIndicator={showsVerticalScrollIndicator} style={{ flex: 1,backgroundColor: colors.background }} contentContainerStyle={p.page} keyboardShouldPersistTaps="handled"><View style={p.row}><View style={{ flex: 1,minWidth: 200,gap: 5 }}><Text role="heading" aria-level={1} style={p.title}>{title}</Text><Text style={p.muted}>{subtitle}</Text></View>{action}</View>{children}</ScrollView>;
}
export function ProgramButton({ title,onPress,secondary=false,disabled=false }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} onPress={onPress} style={[p.button,secondary && p.secondary,disabled && { opacity: .45 }]}><Text style={{ color: secondary ? colors.primary : '#FFF',fontWeight: '600',fontSize: 12 }}>{title}</Text></Pressable>;
}
export function ProgramField({ label,value,onChange,numeric=false,hint,multiline=false,editable=true }: { label: string; value: string; onChange: (value: string) => void; numeric?: boolean; hint?: string; multiline?: boolean; editable?: boolean }) {
  return <View style={{ flexGrow: 1,flexBasis: 180,minWidth: 0,gap: 6 }}><Text style={p.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChange} editable={editable} keyboardType={numeric ? 'decimal-pad' : 'default'} multiline={multiline} style={[p.input,multiline && { minHeight: 70 },!editable && { backgroundColor: colors.background }]} />{!!hint && <Text style={p.muted}>{hint}</Text>}</View>;
}
export function ProgramPanel({ title,children,compact=false }: { title?: string; children: ReactNode; compact?: boolean }) { return <View style={[p.panel,compact && { padding: 12,gap: 10 }]}>{title && <Text role="heading" aria-level={2} style={[p.heading,compact && { fontSize: 14,lineHeight: 20 }]}>{title}</Text>}{children}</View>; }
export function ProgramTabs({ items,value,onChange }: { items: { key: string; label: string }[]; value: string; onChange: (key: string) => void }) {
  return <View style={[p.row,{ borderBottomWidth: 1,borderBottomColor: colors.border }]}>{items.map(item => <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: value === item.key }} onPress={() => onChange(item.key)} style={{ minHeight: 44,paddingHorizontal: 12,justifyContent: 'center',borderBottomWidth: 2,borderBottomColor: value === item.key ? colors.primary : 'transparent' }}><Text style={{ color: value === item.key ? colors.primary : colors.muted,fontSize: 12,fontWeight: '600' }}>{item.label}</Text></Pressable>)}</View>;
}
export function ProgramState({ loading,error,empty,retry }: { loading?: boolean; error?: string; empty?: string; retry: () => void }) {
  if (loading) return <View style={p.state}><ActivityIndicator color={colors.primary} /><Text style={p.muted}>Đang tải…</Text></View>;
  if (error) return <View style={p.state}><Text role="alert" style={p.error}>{error}</Text><ProgramButton secondary title="Thử lại" onPress={retry} /></View>;
  if (empty) return <View style={p.state}><Text style={p.muted}>{empty}</Text></View>;
  return null;
}
export function ProgramPager({ page,totalPages,onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  return totalPages > 1 ? <View style={[p.row,{ justifyContent: 'space-between' }]}><ProgramButton secondary title="Trước" disabled={page <= 1} onPress={() => onChange(page-1)} /><Text style={p.muted}>{page}/{totalPages}</Text><ProgramButton secondary title="Sau" disabled={page >= totalPages} onPress={() => onChange(page+1)} /></View> : null;
}
export const p = StyleSheet.create({
  page: { padding: 20,gap: 20,paddingBottom: 40,width: '100%',maxWidth: 1440,alignSelf: 'center' },
  row: { flexDirection: 'row',flexWrap: 'wrap',alignItems: 'center',gap: 12 },
  panel: { padding: 18,gap: 16,backgroundColor: colors.surface,borderWidth: 1,borderColor: colors.border,borderRadius: 10,minWidth: 0 },
  title: { fontSize: 24,lineHeight: 32,fontWeight: '700',color: colors.text },heading: { fontSize: 16,lineHeight: 23,fontWeight: '700',color: colors.text },
  label: { fontSize: 12,lineHeight: 19,fontWeight: '600',color: colors.text },muted: { fontSize: 12,lineHeight: 19,color: colors.muted },
  input: { borderWidth: 1,borderColor: colors.border,borderRadius: 6,minHeight: 42,paddingHorizontal: 10,paddingVertical: 8,fontSize: 13,color: colors.text,backgroundColor: colors.surface },
  button: { minHeight: 40,paddingHorizontal: 14,paddingVertical: 10,borderRadius: 6,alignItems: 'center',justifyContent: 'center',backgroundColor: colors.primary },secondary: { backgroundColor: colors.primarySoft },
  state: { padding: 24,gap: 12,alignItems: 'center',justifyContent: 'center' },error: { color: '#B72432',fontSize: 12,lineHeight: 19 },
  notice: { fontSize: 12,lineHeight: 19,padding: 12,backgroundColor: '#EAF7EE',color: '#24763E',borderRadius: 6 },
  line: { borderBottomWidth: 1,borderBottomColor: colors.border,paddingVertical: 12,gap: 9 },
});
