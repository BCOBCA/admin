import { createElement } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ImagePlus } from 'lucide-react-native';
import type { BannerDraft } from '../../features/banners';
import { colors } from '../../theme';
import { SponsorshipDateTimeField } from '../programs/SponsorshipDateTimeField';

export function BannerForm({ draft, busy, onChange, onUpload }: { draft: BannerDraft; busy: boolean; onChange: (draft: BannerDraft) => void; onUpload: (file: File) => void }) {
  const change = (key: keyof BannerDraft, value: string | boolean) => onChange({ ...draft, [key]: value });
  return <View style={{ gap: 16 }}>
    <View style={s.preview}>
      {/^https?:\/\//i.test(draft.imageUrl.trim()) ? <Image accessibilityLabel="Ảnh xem trước banner" source={{ uri: draft.imageUrl.trim() }} style={{ width: '100%', height: 150 }} resizeMode="contain" />
        : <><ImagePlus size={30} color={colors.muted} /><Text style={s.hint}>Chọn ảnh để xem trước banner</Text></>}
    </View>
    <View style={{ gap: 8 }}><Text style={s.label}>Ảnh banner</Text>
      {Platform.OS === 'web' && createElement('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', disabled: busy, 'aria-label': 'Tải ảnh banner', style: { fontSize: 12, width: '100%' }, onChange: (event: { target: HTMLInputElement }) => {
        const file = event.target.files?.[0]; event.target.value = ''; if (file) onUpload(file);
      } })}
      <Text style={s.hint}>JPG, PNG hoặc WebP, tối đa 5 MB. Nên dùng ảnh ngang rõ nét.</Text>
      <TextInput accessibilityLabel="Đường dẫn ảnh banner" value={draft.imageUrl} editable={!busy} onChangeText={value => change('imageUrl', value)} placeholder="Hoặc nhập đường dẫn ảnh https://..." autoCapitalize="none" maxLength={2000} style={s.input} />
    </View>
    <View style={{ gap: 6 }}><Text style={s.label}>Liên kết khi nhấn banner (không bắt buộc)</Text><TextInput accessibilityLabel="Liên kết banner" value={draft.targetUrl} editable={!busy} onChangeText={value => change('targetUrl', value)} placeholder="https://..." autoCapitalize="none" maxLength={2000} style={s.input} /></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {(['startsAt', 'endsAt'] as const).map(key => <View key={key} style={{ flex: 1, minWidth: 180 }}>
        <SponsorshipDateTimeField label={key === 'startsAt' ? 'Bắt đầu hiển thị' : 'Kết thúc hiển thị'} value={draft[key].replace('T', ' ')} disabled={busy} onChange={value => change(key, value.replace(' ', 'T'))} />
      </View>)}
    </View>
    <Text style={s.hint}>Banner chỉ hiển thị trong khoảng thời gian đã chọn.</Text>
    <Pressable accessibilityRole="checkbox" accessibilityLabel="Cho phép hiển thị banner" accessibilityState={{ checked: draft.isActive, disabled: busy }} disabled={busy} onPress={() => change('isActive', !draft.isActive)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 }}>
      <View style={{ width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderColor: draft.isActive ? colors.primary : colors.border, backgroundColor: draft.isActive ? colors.primary : colors.surface, alignItems: 'center', justifyContent: 'center' }}>{draft.isActive && <Text style={{ color: '#FFF', fontSize: 12 }}>✓</Text>}</View><Text style={s.label}>Cho phép hiển thị banner</Text>
    </Pressable>
  </View>;
}
const s = StyleSheet.create({
  preview: { height: 150, borderRadius: 10, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', gap: 10, overflow: 'hidden' },
  label: { fontSize: 12, fontWeight: '600', color: colors.text },
  hint: { fontSize: 11, lineHeight: 17, color: colors.muted },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 7, paddingHorizontal: 10, paddingVertical: 9, minHeight: 40, fontSize: 12, color: colors.text, backgroundColor: colors.surface },
});
