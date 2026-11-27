import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { decodeStoreDocument, type StoreDocument } from '../../features/storeDocuments';
import { api } from '../../services/api';
import { ui } from './StoreControls';

const labels: Record<string, string> = { license: 'Giấy phép kinh doanh', identityFront: 'CCCD mặt trước', identityBack: 'CCCD mặt sau' };

function DocumentCard({ path, label, license, wide, onOpen }: { path: string; label: string; license: boolean; wide: boolean; onOpen: (file: StoreDocument) => void }) {
  const [result, setResult] = useState<{ file: StoreDocument | null; error: string }>({ file: null, error: '' });
  const [attempt, setAttempt] = useState(0);
  const [imageError, setImageError] = useState(false);
  useEffect(() => {
    let active = true;
    void api.get(path).then(decodeStoreDocument).then(file => {
      if (active) setResult({ file, error: '' });
    }).catch(error => {
      if (active) setResult({ file: null, error: error instanceof Error ? error.message : 'Không thể tải giấy tờ.' });
    });
    return () => { active = false; };
  }, [path, attempt]);
  const retry = () => { setResult({ file: null, error: '' }); setImageError(false); setAttempt(value => value + 1); };
  const { file, error } = result;
  return <View style={[styles.card, wide && !license && styles.half]}>
    <Text style={styles.title}>{label}</Text>
    {error || imageError ? <View style={styles.status}><Text role="alert" style={ui.error}>{error || 'Không thể hiển thị ảnh giấy tờ.'}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Tải lại ${label}`} onPress={retry} style={ui.secondary}><Text style={ui.bodyText}>Thử lại</Text></Pressable></View>
      : !file ? <View style={styles.status}><ActivityIndicator color="#E82435" /><Text accessibilityLiveRegion="polite" style={ui.muted}>Đang tải {label.toLocaleLowerCase('vi-VN')}…</Text></View>
      : file.contentType.startsWith('image/') ? <Pressable accessibilityRole="button" accessibilityLabel={`Xem ${label}`} onPress={() => onOpen(file)} style={styles.preview}>
        <Image accessibilityLabel={label} source={{ uri: `data:${file.contentType};base64,${file.content}` }} resizeMode="contain" onError={() => setImageError(true)} style={[styles.image, license && wide && styles.license]} />
      </Pressable> : <View style={styles.status}><Text style={ui.bodyText}>{file.fileName} · PDF</Text><Pressable accessibilityRole="button" accessibilityLabel={`Mở ${label}`} onPress={() => onOpen(file)} style={ui.secondary}><Text style={ui.bodyText}>Mở tài liệu</Text></Pressable></View>}
  </View>;
}

export function StoreVerificationDocuments({ storeId, verificationId, documents, onOpen }: { storeId: string; verificationId: string; documents: string[]; onOpen: (file: StoreDocument) => void }) {
  const { width } = useWindowDimensions();
  return <View style={styles.grid}>{documents.map(kind => <DocumentCard key={`${storeId}/${verificationId}/${kind}`} path={`/admin/stores/${storeId}/verifications/${verificationId}/documents/${kind}`} label={labels[kind] ?? kind} license={kind === 'license'} wide={width >= 1000} onOpen={onOpen} />)}</View>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '100%', minWidth: 0, borderWidth: 1, borderColor: '#EDE9F0', borderRadius: 8, overflow: 'hidden' },
  half: { width: '48%', flexGrow: 1 },
  title: { fontSize: 13, fontWeight: '600', color: '#3A3641', padding: 10 },
  preview: { backgroundColor: '#F8F7FA', padding: 8 },
  image: { width: '100%', aspectRatio: 1.586, maxHeight: 240 },
  license: { aspectRatio: undefined, height: 320, maxHeight: 320 },
  status: { minHeight: 140, padding: 16, alignItems: 'center', justifyContent: 'center', gap: 12 },
});
