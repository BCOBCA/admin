import { useState } from 'react';
import { X } from 'lucide-react-native';
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { SupportAttachment } from '../../features/support';

export function SupportImageViewer({ file, onClose }: { file: SupportAttachment; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  return <Modal visible transparent animationType="none" onRequestClose={onClose}>
    <View style={s.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Đóng ảnh bằng nền ngoài" onPress={onClose} style={StyleSheet.absoluteFill} />
      <View role="dialog" accessibilityViewIsModal accessibilityLabel="Xem ảnh đính kèm" style={[s.dialog, { height: Math.max(200, height - 64) }]}>
        <View style={s.header}><View style={s.title}><Text style={s.eyebrow}>Ảnh đính kèm</Text><Text numberOfLines={2} style={s.filename}>{file.name}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Đóng ảnh đính kèm" onPress={onClose} style={s.close}><X size={22} color="#FFF" /></Pressable></View>
        <View style={s.imageArea}>
          {!failed && <Image key={revision} source={{ uri: file.url }} accessibilityLabel={`Ảnh phóng lớn: ${file.name}`} resizeMode="contain" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} style={s.image} />}
          {!loaded && !failed && <View style={s.state}><ActivityIndicator color="#FFF" /><Text style={s.help}>Đang tải ảnh…</Text></View>}
          {failed && <View style={s.state}><Text role="alert" style={s.help}>Không tải được ảnh.</Text><Pressable accessibilityRole="button" onPress={() => { setFailed(false); setLoaded(false); setRevision(value => value + 1); }} style={s.retry}><Text style={s.retryText}>Thử lại</Text></Pressable></View>}
        </View>
      </View>
    </View>
  </Modal>;
}
const s = StyleSheet.create({
  overlay: { flex: 1, padding: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#13101CEB' },
  dialog: { width: '100%', maxWidth: 1200, maxHeight: '100%', borderRadius: 12, overflow: 'hidden', backgroundColor: '#211D2A', borderWidth: 1, borderColor: '#FFFFFF24' },
  header: { minHeight: 64, paddingVertical: 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 1, borderBottomColor: '#FFFFFF20' },
  title: { flex: 1, minWidth: 0, gap: 4 }, eyebrow: { fontSize: 10, color: '#BDB3CB' }, filename: { fontSize: 13, lineHeight: 19, color: '#FFF', fontWeight: '600' }, close: { width: 40, height: 40, borderRadius: 8, backgroundColor: '#FFFFFF12', alignItems: 'center', justifyContent: 'center' },
  imageArea: { flex: 1, minHeight: 0, padding: 12 }, image: { width: '100%', height: '100%' }, state: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', gap: 12 }, help: { fontSize: 13, color: '#D7CFDF' }, retry: { minHeight: 36, paddingHorizontal: 16, borderRadius: 6, backgroundColor: '#FFFFFF20', alignItems: 'center', justifyContent: 'center' }, retryText: { fontSize: 12, color: '#FFF' },
});
