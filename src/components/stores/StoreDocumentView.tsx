import { Image, Platform, Pressable, Text, View } from 'react-native';
import { StoreDialog, ui } from './StoreControls';

import type { StoreDocument } from '../../features/storeDocuments';
export type { StoreDocument } from '../../features/storeDocuments';
export function StoreDocumentView({ file, onClose }: { file: StoreDocument; onClose: () => void }) {
  const download = () => {
    if (Platform.OS !== 'web') return;
    const bytes = Uint8Array.from(atob(file.content), ch => ch.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: file.contentType }));
    const link = document.createElement('a'); link.href = url; link.download = file.fileName; link.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  return <StoreDialog visible title={file.fileName} onClose={onClose}><View style={{ gap: 14 }}><Text style={ui.muted}>Giấy tờ xác minh riêng tư của cửa hàng.</Text>{file.contentType.startsWith('image/') ? <Image accessibilityLabel={file.fileName} source={{ uri: `data:${file.contentType};base64,${file.content}` }} style={{ width: '100%', height: 400 }} resizeMode="contain" /> : <Text style={ui.bodyText}>Tài liệu PDF. Tải về để xem nội dung.</Text>}{Platform.OS === 'web' && <Pressable accessibilityRole="button" onPress={download} style={ui.primary}><Text style={ui.primaryText}>Tải giấy tờ</Text></Pressable>}</View></StoreDialog>;
}
