import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image as ImageIcon, Plus, RefreshCw, Trash2 } from 'lucide-react-native';
import { api } from '../services/api';
import { useCaseData } from '../features/useCaseData';
import { bannerInput, bannerStatus, bannerStatusLabels, imageUpload, newBannerDraft, readBanners, readUploadedImage, type Banner } from '../features/banners';
import { BannerForm } from '../components/banners/BannerForm';
import { StoreDialog } from '../components/stores/StoreControls';
import { colors } from '../theme';

function Action({ title, onPress, disabled, secondary = false, danger = false }: { title: string; onPress: () => void; disabled?: boolean; secondary?: boolean; danger?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ minHeight: 38, paddingHorizontal: 14, borderRadius: 7, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: secondary ? colors.background : colors.primary, opacity: disabled ? .5 : pressed ? .75 : 1 })}>
    {danger && <Trash2 size={14} color={secondary ? colors.primary : '#FFF'} />}<Text style={{ color: secondary ? danger ? colors.primary : colors.text : '#FFF', fontSize: 12, fontWeight: '600' }}>{title}</Text>
  </Pressable>;
}
const dateLabel = (value: string) => new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));

export default function BannersScreen() {
  const wide = useWindowDimensions().width >= 1100;
  const [page, setPage] = useState(1), [revision, setRevision] = useState(0);
  const list = useCaseData(`/admin/banners?page=${page}&pageSize=12`, readBanners, revision);
  const [adding, setAdding] = useState(false), [removing, setRemoving] = useState<Banner | null>(null);
  const [draft, setDraft] = useState(newBannerDraft);
  const [operation, setOperation] = useState<'upload' | 'save' | 'delete' | null>(null);
  const [error, setError] = useState(''), [message, setMessage] = useState('');
  const lock = useRef(false);
  const busy = operation !== null;
  const refresh = () => setRevision(value => value + 1);
  const run = async (kind: NonNullable<typeof operation>, work: () => Promise<void>) => {
    if (lock.current) return; lock.current = true; setOperation(kind); setError(''); setMessage('');
    try { await work(); } catch (e) { setError(e instanceof Error ? e.message : 'Không xử lý được banner. Vui lòng thử lại.'); }
    finally { lock.current = false; setOperation(null); }
  };
  const add = () => { if (lock.current) return; setDraft(newBannerDraft()); setError(''); setMessage(''); setAdding(true); };
  const upload = (file: File) => void run('upload', async () => {
    const form = imageUpload(file);
    const imageUrl = readUploadedImage(await api.request('/admin/uploads/images', 'POST', form, undefined, { timeoutMs: 60000 }));
    setDraft(current => ({ ...current, imageUrl }));
  });
  const save = () => void run('save', async () => {
    await api.request('/admin/banners', 'POST', bannerInput(draft));
    setAdding(false); setPage(1); refresh(); setMessage('Đã thêm banner. Banner sẽ hiển thị theo lịch đã chọn.');
  });
  const remove = () => { if (!removing) return; const item = removing; void run('delete', async () => {
    await api.request(`/admin/banners/${item.id}`, 'DELETE');
    setRemoving(null); if (list.data?.items.length === 1 && page > 1) setPage(page - 1);
    refresh(); setMessage('Đã xóa banner.');
  }); };
  return <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: wide ? 24 : 14, gap: 18, width: '100%', maxWidth: 1500, alignSelf: 'center' }}>
    <View style={s.between}>
      <View style={{ flex: 1, gap: 5 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><ImageIcon color={colors.primary} size={23} /><Text accessibilityRole="header" style={s.title}>Quản lý banner</Text></View><Text style={s.muted}>Quản lý hình ảnh trình chiếu ở đầu trang chủ.</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Thêm banner" disabled={busy} onPress={add} style={[s.add, busy && { opacity: .5 }]}><Plus color="#FFF" size={17} /><Text style={{ color: '#FFF', fontSize: 12, fontWeight: '600' }}>Thêm banner</Text></Pressable>
    </View>
    {!!message && <Text accessibilityLiveRegion="polite" style={s.success}>{message}</Text>}
    <View style={s.panel}>
      <View style={s.between}><Text style={s.subtitle}>Danh sách banner{list.data ? ` (${list.data.totalItems})` : ''}</Text><Pressable accessibilityRole="button" accessibilityLabel="Làm mới banner" disabled={busy} onPress={refresh} style={{ minHeight: 38, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}><RefreshCw size={14} color={colors.muted} /><Text style={s.muted}>Làm mới</Text></Pressable></View>
      {list.loading && <ActivityIndicator accessibilityLabel="Đang tải banner" color={colors.primary} style={{ margin: 30 }} />}
      {!!list.error && <View style={{ gap: 10 }}><Text accessibilityRole="alert" style={s.error}>{list.error}</Text><Action title="Thử lại" onPress={refresh} secondary /></View>}
      {list.data && !list.data.items.length && <View style={{ alignItems: 'center', paddingVertical: 40, gap: 10 }}><ImageIcon size={36} color={colors.muted} /><Text style={s.subtitle}>Chưa có banner</Text><Text style={s.muted}>Thêm ảnh để hiển thị banner trên trang chủ.</Text><Action title="Thêm banner đầu tiên" onPress={add} disabled={busy} /></View>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16 }}>
        {list.data?.items.map(banner => {
          const status = bannerStatus(banner);
          return <View key={banner.id} style={[s.card, { width: wide ? '48.8%' : '100%' }]}>
            <Image source={{ uri: banner.imageUrl }} accessibilityLabel="Ảnh banner trang chủ" style={s.image} resizeMode="contain" />
            <View style={{ padding: 14, gap: 10 }}>
              <View style={s.between}><View style={{ borderRadius: 5, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: status === 'active' ? '#E8F6EE' : status === 'scheduled' ? '#FFF4D8' : colors.background }}><Text style={{ fontSize: 11, fontWeight: '600', color: status === 'active' ? '#23794A' : status === 'scheduled' ? '#926311' : colors.muted }}>{bannerStatusLabels[status]}</Text></View>
                <Action title="Xóa banner" danger secondary disabled={busy} onPress={() => { setRemoving(banner); setError(''); setMessage(''); }} /></View>
              <Text style={s.muted}>Bắt đầu: {dateLabel(banner.startsAt)}</Text><Text style={s.muted}>Kết thúc: {dateLabel(banner.endsAt)}</Text>
              <Text numberOfLines={1} style={s.muted}>{banner.targetUrl ? `Liên kết: ${banner.targetUrl}` : 'Không gắn liên kết'}</Text>
            </View>
          </View>;
        })}
      </View>
      {list.data && list.data.totalPages > 1 && <View style={[s.between, { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 16 }]}>
        <Text style={s.muted}>Trang {page}/{list.data.totalPages}</Text><View style={{ flexDirection: 'row', gap: 8 }}><Action title="Trang trước" secondary disabled={busy || page <= 1} onPress={() => setPage(page - 1)} /><Action title="Trang sau" secondary disabled={busy || page >= list.data!.totalPages} onPress={() => setPage(page + 1)} /></View>
      </View>}
    </View>
    <StoreDialog visible={adding} title="Thêm banner" maxWidth={620} onClose={() => { if (!lock.current) { setAdding(false); setError(''); } }}>
      <View style={{ gap: 16 }}><BannerForm draft={draft} busy={busy} onChange={setDraft} onUpload={upload} />
        {operation === 'upload' && <Text accessibilityLiveRegion="polite" style={s.muted}>Đang tải ảnh lên...</Text>}
        {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}><Action title="Hủy" secondary disabled={busy} onPress={() => setAdding(false)} /><Action title={operation === 'save' ? 'Đang lưu...' : 'Lưu banner'} disabled={busy} onPress={save} /></View>
      </View>
    </StoreDialog>
    <StoreDialog visible={!!removing} title="Xóa banner?" onClose={() => { if (!lock.current) { setRemoving(null); setError(''); } }}>
      <View style={{ gap: 16 }}>{removing && <Image source={{ uri: removing.imageUrl }} accessibilityLabel="Banner sẽ xóa" resizeMode="contain" style={[s.image, { height: 130 }]} />}
        <Text style={{ color: colors.text, fontSize: 13, lineHeight: 20 }}>Banner này sẽ bị xóa khỏi danh sách và không còn hiển thị trên trang chủ.</Text>
        {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}><Action title="Hủy" secondary disabled={busy} onPress={() => setRemoving(null)} /><Action title={operation === 'delete' ? 'Đang xóa...' : 'Xác nhận xóa'} danger disabled={busy} onPress={remove} /></View>
      </View>
    </StoreDialog>
  </ScrollView>;
}
const s = StyleSheet.create({
  between: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { color: colors.text, fontSize: 22, fontWeight: '700' }, subtitle: { fontSize: 15, fontWeight: '600', color: colors.text }, muted: { fontSize: 12, lineHeight: 18, color: colors.muted },
  add: { minHeight: 40, paddingHorizontal: 14, backgroundColor: colors.primary, borderRadius: 7, flexDirection: 'row', alignItems: 'center', gap: 6 },
  panel: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 18, gap: 16 },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.surface },
  image: { width: '100%', height: 180, backgroundColor: colors.background },
  error: { color: '#B42B35', backgroundColor: '#FFF0F1', borderRadius: 7, padding: 10, fontSize: 12, lineHeight: 18 },
  success: { color: '#23794A', backgroundColor: '#E8F6EE', borderRadius: 7, padding: 12, fontSize: 12, lineHeight: 18 },
});
