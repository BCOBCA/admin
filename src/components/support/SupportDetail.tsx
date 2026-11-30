import { useState } from 'react';
import { CalendarDays, ExternalLink, FileText, Link2, Maximize2, Send, X } from 'lucide-react-native';
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { feedbackCode, parseSupportContent, replyError, type SupportAttachment, type SupportRequest } from '../../features/support';
import { orderTime } from '../../features/storeOrders';
import { api } from '../../services/api';
import { colors } from '../../theme';
import { ui } from '../stores/StoreControls';
import { SupportBadge } from './SupportTable';
import { SupportImageViewer } from './SupportImageViewer';

export function SupportDetail({ item, onClose, onReplied }: { item: SupportRequest; onClose: () => void; onReplied: () => void }) {
  const [response, setResponse] = useState(item.adminResponse);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fileError, setFileError] = useState('');
  const [preview, setPreview] = useState<SupportAttachment | null>(null);
  const content = parseSupportContent(item.content);
  const open = async (url: string) => { setFileError(''); try { await Linking.openURL(url); } catch { setFileError('Không mở được liên kết hoặc tệp. Vui lòng thử lại.'); } };
  const save = async () => {
    if (saving) return;
    const validation = replyError(response); setError(validation); if (validation) return;
    setSaving(true);
    try { await api.request(`/admin/feedbacks/${item.id}/reply`, 'PUT', { response: response.trim() }); onReplied(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không gửi được phản hồi. Vui lòng thử lại.'); }
    finally { setSaving(false); }
  };
  return <View style={[ui.panel, s.panel]}>
    <View style={s.heading}><View style={s.headerInfo}><Text style={s.code}>{feedbackCode(item.id)}</Text><SupportBadge status={item.status} /></View><Pressable accessibilityRole="button" accessibilityLabel="Đóng chi tiết yêu cầu" disabled={saving} onPress={onClose} style={s.close}><X size={18} color="#8A7E94" /></Pressable></View>
    <Text role="heading" aria-level={2} style={s.subject}>{item.subject}</Text>
    <View style={s.divider} />
    <View style={s.group}><Text style={s.label}>Nội dung yêu cầu</Text><View style={s.message}><Text selectable style={s.body}>{content.message}</Text></View></View>
    {content.links.length > 0 && <View style={s.group}><Text style={s.label}>Liên kết minh họa</Text>{content.links.map(url => <Pressable key={url} accessibilityRole="link" accessibilityLabel={`Mở liên kết minh họa ${url}`} onPress={() => void open(url)} style={s.link}><Link2 size={14} color="#9A8BA4" /><Text numberOfLines={2} style={s.linkText}>{url}</Text><ExternalLink size={13} color={colors.primary} /></Pressable>)}</View>}
    <View style={s.group}><Text style={s.label}>Tệp đính kèm ({content.attachments.length})</Text>{content.attachments.length ? <View style={s.attachments}>{content.attachments.map(file => <Pressable key={file.url} accessibilityRole={file.image ? 'button' : 'link'} accessibilityLabel={file.image ? `Xem ảnh ${file.name}` : `Mở tệp ${file.name}`} onPress={() => file.image ? setPreview(file) : void open(file.url)} style={s.attachment}>{file.image ? <Image source={{ uri: file.url }} resizeMode="contain" accessibilityLabel={file.name} style={s.preview} /> : <View style={s.document}><FileText size={27} color={colors.primary} /></View>}<View style={s.fileName}><Text numberOfLines={2} style={s.fileText}>{file.name}</Text>{file.image ? <Maximize2 size={11} color={colors.primary} /> : <ExternalLink size={11} color={colors.primary} />}</View></Pressable>)}</View> : <Text style={ui.muted}>Không có tệp đính kèm.</Text>}</View>
    {!!fileError && <Text role="alert" style={ui.error}>{fileError}</Text>}
    <View style={s.time}><CalendarDays size={14} color="#9A8BA4" /><Text style={ui.muted}>Thời gian gửi</Text><Text style={s.timeText}>{orderTime(item.createdAt)}</Text></View>
    <View style={s.divider} />
    <View style={s.group}><Text style={s.label}>Phản hồi của admin</Text><TextInput accessibilityLabel="Nội dung phản hồi của admin" placeholder="Nhập nội dung phản hồi cho người dùng…" placeholderTextColor="#A297AD" value={response} onChangeText={setResponse} multiline editable={!saving} maxLength={10000} textAlignVertical="top" style={s.textarea} />{item.status === 'RESOLVED' && <Text style={ui.muted}>Người dùng đã nhận phản hồi. Bạn có thể cập nhật nội dung tại đây.</Text>}</View>
    {!!error && <Text role="alert" style={ui.error}>{error}</Text>}
    <View style={s.footer}><Pressable accessibilityRole="button" disabled={saving} onPress={onClose} style={s.cancel}><Text style={ui.bodyText}>Hủy</Text></Pressable><Pressable accessibilityRole="button" accessibilityState={{ disabled: saving, busy: saving }} disabled={saving} onPress={() => void save()} style={[s.submit, saving && { opacity: .65 }]}>{saving ? <ActivityIndicator size="small" color="#FFF" /> : <Send size={14} color="#FFF" />}<Text style={ui.primaryText}>{saving ? 'Đang gửi…' : item.status === 'RESOLVED' ? 'Cập nhật phản hồi' : 'Gửi phản hồi'}</Text></Pressable></View>
    {preview && <SupportImageViewer key={preview.url} file={preview} onClose={() => setPreview(null)} />}
  </View>;
}
const s = StyleSheet.create({
  panel: { padding: 20, borderRadius: 12, gap: 16 }, heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, headerInfo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, flex: 1 }, code: { fontSize: 15, fontWeight: '700', color: colors.primary }, close: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 5 }, subject: { fontSize: 14, fontWeight: '600', color: '#382C42', lineHeight: 22 }, divider: { height: 1, backgroundColor: '#F0ECF2' }, group: { gap: 8 }, label: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: '#3E3349' }, message: { backgroundColor: '#F8F7FA', borderWidth: 1, borderColor: '#EFEBF3', borderRadius: 7, padding: 12 }, body: { fontSize: 12, lineHeight: 20, color: '#53465F' }, link: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, borderWidth: 1, borderColor: '#EBE5EF', borderRadius: 6 }, linkText: { flex: 1, minWidth: 0, color: colors.primary, fontSize: 11, lineHeight: 18 }, attachments: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, attachment: { maxWidth: '100%', width: 164, borderWidth: 1, borderColor: '#EDE7F1', borderRadius: 7, overflow: 'hidden' }, preview: { width: '100%', height: 112, backgroundColor: '#F8F7FA' }, document: { height: 72, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF5F4' }, fileName: { padding: 8, flexDirection: 'row', alignItems: 'center', gap: 5 }, fileText: { fontSize: 10, color: '#8D7D98', flex: 1, minWidth: 0 }, time: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 }, timeText: { color: '#6A5A78', fontSize: 11 }, textarea: { minHeight: 140, padding: 12, borderWidth: 1, borderColor: '#E5DDEB', borderRadius: 7, fontSize: 12, lineHeight: 20, color: colors.text }, footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 9, paddingTop: 4 }, cancel: { minHeight: 36, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E5DDEB', borderRadius: 6 }, submit: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 13, minHeight: 36, borderRadius: 6, backgroundColor: colors.primary },
});
