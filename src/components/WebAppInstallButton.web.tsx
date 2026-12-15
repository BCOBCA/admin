import { useRef, useState, useSyncExternalStore, type ComponentRef } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, ChevronRight, Download, Smartphone, X } from 'lucide-react-native';
import { currentInstallationHelp, webAppInstall } from '../features/web-app-install-runtime';

export function WebAppInstallButton({ variant = 'row', disabled = false }: { variant?: 'row' | 'card' | 'menu'; disabled?: boolean }) {
  const state = useSyncExternalStore(webAppInstall.subscribe, webAppInstall.getSnapshot, webAppInstall.getSnapshot);
  const [helpOpen, setHelpOpen] = useState(false), [notice, setNotice] = useState('');
  const closeButton = useRef<ComponentRef<typeof Pressable>>(null);
  const help = currentInstallationHelp();
  const label = state.installed ? 'Đã cài web app' : 'Tải web app';
  const blocked = disabled || state.busy || state.installed;
  const openInstall = async () => {
    if (blocked) return;
    setNotice('');
    const result = await webAppInstall.install();
    if (result === 'guide' || result === 'error') setHelpOpen(true);
    else if (result === 'dismissed') setNotice('Bạn đã hủy cài đặt. Có thể nhấn “Tải web app” để thử lại.');
    else if (result === 'accepted') setNotice('Đã xác nhận yêu cầu. Hoàn tất các bước cài đặt trong trình duyệt.');
  };
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: blocked, busy: state.busy }} disabled={blocked} onPress={() => void openInstall()}
      style={({ pressed }) => [s.button, variant === 'card' ? s.card : variant === 'menu' ? s.menu : s.row, (pressed || blocked) && { opacity: .6 }]}>
      {state.installed ? <CheckCircle2 size={variant === 'menu' ? 17 : 22} color="#D9343E" /> : <Download size={variant === 'menu' ? 17 : 22} color={variant === 'row' ? '#29252D' : '#D9343E'} />}
      <View style={s.copy}><Text style={[s.label, variant === 'row' && s.rowLabel, variant === 'menu' && s.menuLabel]}>{state.busy ? 'Đang mở cài đặt…' : label}</Text>
        {variant === 'card' && <Text style={s.description}>Thêm ứng dụng vào máy tính hoặc màn hình chính điện thoại.</Text>}
      </View>
      {variant !== 'menu' && <ChevronRight size={18} color="#85818B" />}
    </Pressable>
    {!!notice && !state.installed && <Text accessibilityLiveRegion="polite" style={s.notice}>{notice}</Text>}
    <Modal visible={helpOpen} transparent animationType="fade" onRequestClose={() => setHelpOpen(false)} onShow={() => closeButton.current?.focus()}>
      <View style={s.overlay}>
        <ScrollView style={s.scroll} contentContainerStyle={s.center} keyboardShouldPersistTaps="handled">
          <View accessibilityViewIsModal style={s.dialog}>
            <View style={s.top}><View style={s.symbol}><Smartphone size={25} color="#D9343E" /></View><Pressable ref={closeButton} accessibilityRole="button" accessibilityLabel="Đóng hướng dẫn cài web app" onPress={() => setHelpOpen(false)} style={s.close}><X size={22} color="#686371" /></Pressable></View>
            <Text accessibilityRole="header" style={s.title}>{help.title}</Text>
            <Text style={s.description}>Thêm biểu tượng ứng dụng để mở nhanh từ thiết bị của bạn.</Text>
            {!!state.error && <Text accessibilityRole="alert" style={s.error}>{state.error}</Text>}
            {help.steps.map((step, index) => <View key={step} style={s.step}><Text style={s.number}>{index + 1}</Text><Text style={s.stepText}>{step}</Text></View>)}
            <Text style={s.footnote}>Ứng dụng cần kết nối Internet để tải dữ liệu.</Text>
            <Pressable accessibilityRole="button" onPress={() => setHelpOpen(false)} style={s.done}><Text style={s.doneText}>Đã hiểu</Text></Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  </>;
}

const s = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  row: { minHeight: 52, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#E8E5EB' },
  card: { minHeight: 68, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E8E5EB', backgroundColor: '#FFFFFF' },
  menu: { minHeight: 44, borderTopWidth: 1, borderTopColor: '#E8E5EB', gap: 9 },
  copy: { flex: 1, minWidth: 0, gap: 5 }, label: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: '#29252D' }, rowLabel: { fontSize: 15, fontWeight: '400' }, menuLabel: { fontSize: 13, fontWeight: '400' },
  description: { fontSize: 12, lineHeight: 19, color: '#706B78' }, notice: { paddingHorizontal: 12, paddingVertical: 8, fontSize: 12, lineHeight: 18, color: '#706B78' },
  overlay: { flex: 1, backgroundColor: '#21172966', justifyContent: 'center', alignItems: 'center', padding: 20 }, scroll: { width: '100%' }, center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  dialog: { width: '100%', maxWidth: 420, padding: 22, borderRadius: 20, backgroundColor: '#FFFFFF', gap: 16 }, top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  symbol: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF0F1' }, close: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, lineHeight: 29, fontWeight: '700', color: '#29252D' }, step: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 }, number: { width: 24, height: 24, borderRadius: 12, textAlign: 'center', lineHeight: 24, backgroundColor: '#FFF0F1', color: '#C72E38', fontSize: 12, fontWeight: '700' },
  stepText: { flex: 1, fontSize: 14, lineHeight: 22, color: '#403A46' }, footnote: { fontSize: 12, lineHeight: 18, color: '#79727F' }, error: { color: '#BB2434', fontSize: 12, lineHeight: 18 },
  done: { minHeight: 44, borderRadius: 9, justifyContent: 'center', alignItems: 'center', backgroundColor: '#D9343E' }, doneText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});
