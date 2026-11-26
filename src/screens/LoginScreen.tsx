import { useRef, useState, type ComponentRef } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Stack } from 'expo-router';
import { ChartNoAxesColumnIncreasing, Check, Eye, EyeOff, LockKeyhole, LogIn, Settings, ShoppingBag, ShoppingCart, Store, UserRound, UsersRound } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useSession } from '../auth/SessionProvider';

const benefits = [
  { icon: ChartNoAxesColumnIncreasing, text: 'Theo dõi doanh thu & đơn hàng' },
  { icon: Store, text: 'Quản lý cửa hàng, sản phẩm, khuyến mãi' },
  { icon: UsersRound, text: 'Quản lý người dùng, đối tác, đại lý' },
  { icon: Settings, text: 'Cấu hình hệ thống & vận hành' },
];

function LoginBackground() {
  return <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden>
    <Svg width="100%" height="100%" viewBox="0 0 1216 616" preserveAspectRatio="none">
      <Defs><LinearGradient id="red" x1="0" y1="0" x2="1" y2="0.7"><Stop offset="0" stopColor="#A6191C" /><Stop offset="0.6" stopColor="#C83030" /><Stop offset="1" stopColor="#FF7866" /></LinearGradient></Defs>
      <Rect width="1216" height="616" fill="#FCF7F8" />
        <Path d="M0 0H698C586 86 566 169 546 268C518 408 505 501 390 616H0Z" fill="#FFA598" />
        <Path d="M0 0H667C574 98 562 179 547 257C516 381 431 465 270 466C154 467 66 513 0 563Z" fill="url(#red)" />
        <Path d="M0 563C145 464 229 478 326 467C417 457 470 417 511 369C474 454 432 500 327 512C218 524 151 568 91 616H0Z" fill="#F47C71" />
        <Path d="M91 616C228 503 339 513 421 519L390 616Z" fill="#FBCAC3" />
    </Svg>
  </View>;
}

export default function LoginScreen() {
  const { login, error: sessionError } = useSession();
  const { width, height } = useWindowDimensions();
  const mobile = width < 900;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [remember, setRemember] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const [invalid, setInvalid] = useState<'username' | 'password' | null>(null);
  const usernameInput = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  const submit = async () => {
    if (sending.current) return;
    if (!username.trim()) {
      setInvalid('username'); setMessage('Vui lòng nhập tên đăng nhập.'); usernameInput.current?.focus(); return;
    }
    if (!password) {
      setInvalid('password'); setMessage('Vui lòng nhập mật khẩu.'); passwordInput.current?.focus(); return;
    }
    setInvalid(null);
    sending.current = true; setBusy(true); setMessage('');
    try { await login(username, password, remember); setPassword(''); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Không thể đăng nhập. Vui lòng thử lại.'); }
    finally { sending.current = false; setBusy(false); }
  };

  return <ScrollView style={styles.page} contentContainerStyle={[styles.scroll, { minHeight: height }]} keyboardShouldPersistTaps="handled">
    <Stack.Screen options={{ title: 'Đăng nhập quản trị viên' }} />
    {!mobile && <LoginBackground />}
    <View style={[styles.container, { minHeight: height }, mobile && styles.mobileContainer]}>
      {!mobile && <View style={styles.brand}>
        <ShoppingBag size={38} color="#FFFFFF" strokeWidth={2.4} />
        <Text style={styles.brandName}>Sàn Thương Mại Điện Tử</Text>
        <View style={styles.divider} /><Text style={styles.brandDetail}>Quản trị hệ thống</Text>
      </View>}
      <View style={[styles.content, mobile && styles.mobileContent]}>
        {!mobile && <View style={styles.intro}>
          <ShoppingCart size={108} color="#F68773" style={styles.watermark} strokeWidth={1.5} />
          <Text role="heading" aria-level={1} style={styles.headline}>Đăng nhập{'\n'}Quản trị viên</Text>
          <Text style={styles.description}>Quản lý toàn bộ hoạt động của sàn thương mại điện tử{'\n'}một cách tập trung, an toàn và hiệu quả.</Text>
          <View style={styles.benefits}>{benefits.map(({ icon: Icon, text }) => <View key={text} style={styles.benefit}>
            <View style={styles.benefitIcon}><Icon size={23} color="#FFFFFF" strokeWidth={2.5} /></View>
            <Text style={styles.benefitText}>{text}</Text>
          </View>)}</View>
          <View style={styles.illustration}><Image source={require('../../assets/admin-login-art.png')} resizeMode="contain" style={{ width: '100%', height: '100%' }} accessibilityIgnoresInvertColors accessible={false} /></View>
        </View>}

        <View style={[styles.card, mobile && styles.mobileCard]}>
          <View style={styles.cardHeading}>
            <ShoppingBag size={54} color="#D92125" strokeWidth={1.9} />
            <Text role="heading" aria-level={mobile ? 1 : 2} style={[styles.cardTitle, mobile && styles.mobileTitle]}>Sàn Thương Mại Điện Tử</Text>
            <View style={styles.badge}><Text style={styles.badgeText}>Admin Panel</Text></View>
          </View>

          <View style={styles.fields}>
            <View style={styles.field}>
              <View style={styles.labelRow}><UserRound size={16} color="#60616B" /><Text nativeID="username-label" style={styles.label}>Tên đăng nhập</Text></View>
              <TextInput ref={usernameInput} accessibilityLabel="Tên đăng nhập" accessibilityLabelledBy="username-label" aria-invalid={invalid === 'username'} style={[styles.input, invalid === 'username' && styles.invalid]} placeholder="Nhập tên đăng nhập" placeholderTextColor="#858692" value={username} onChangeText={value => { setUsername(value); setInvalid(null); setMessage(''); }} autoCapitalize="none" autoCorrect={false} autoComplete="username" returnKeyType="next" onSubmitEditing={() => passwordInput.current?.focus()} />
            </View>
            <View style={styles.field}>
              <View style={styles.labelRow}><LockKeyhole size={16} color="#60616B" /><Text nativeID="password-label" style={styles.label}>Mật khẩu</Text></View>
              <View style={[styles.passwordBox, invalid === 'password' && styles.invalid]}>
                <TextInput ref={passwordInput} accessibilityLabel="Mật khẩu" accessibilityLabelledBy="password-label" aria-invalid={invalid === 'password'} style={styles.passwordInput} placeholder="Nhập mật khẩu" placeholderTextColor="#858692" value={password} onChangeText={value => { setPassword(value); setInvalid(null); setMessage(''); }} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" returnKeyType="go" onSubmitEditing={submit} />
                <Pressable role="button" accessibilityLabel={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={visible} onPress={() => setVisible(!visible)} style={styles.eye}>{visible ? <Eye size={18} color="#81828E" /> : <EyeOff size={18} color="#81828E" />}</Pressable>
              </View>
            </View>
          </View>

          <View style={styles.options}>
            <Pressable role="checkbox" accessibilityLabel="Ghi nhớ đăng nhập" aria-checked={remember} accessibilityState={{ checked: remember }} onPress={() => setRemember(!remember)} style={styles.remember}>
              <View style={[styles.checkbox, remember && styles.checked]}>{remember && <Check size={13} color="#FFFFFF" strokeWidth={3} />}</View><Text style={styles.optionText}>Ghi nhớ đăng nhập</Text>
            </Pressable>
            <Pressable role="button" onPress={() => { setInvalid(null); setMessage('Vui lòng liên hệ quản trị hệ thống để được hỗ trợ cấp lại mật khẩu.'); }} style={styles.forgot}><Text style={styles.forgotText}>Quên mật khẩu?</Text></Pressable>
          </View>
          {!!(message || sessionError) && <Text role="alert" accessibilityLiveRegion="polite" style={styles.message}>{message || sessionError}</Text>}
          <Pressable role="button" disabled={busy} accessibilityState={{ disabled: busy, busy }} onPress={() => void submit()} style={({ pressed }) => [styles.submit, (pressed || busy) && styles.submitActive]}>
            <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden><Svg width="100%" height="100%"><Defs><LinearGradient id="buttonRed" x1="0" y1="0" x2="0.2" y2="1"><Stop offset="0" stopColor="#FC5949" /><Stop offset="1" stopColor="#C41019" /></LinearGradient></Defs><Rect width="100%" height="100%" rx="11" fill="url(#buttonRed)" /></Svg></View>
            <LogIn size={21} color="#FFFFFF" strokeWidth={2.5} /><Text style={styles.submitText}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#FCF7F8' },
  scroll: { flexGrow: 1 },
  container: { width: '100%', maxWidth: 1440, alignSelf: 'center', paddingHorizontal: '5.3%', paddingTop: 20, paddingBottom: 28 },
  mobileContainer: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 36 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 42 },
  brandName: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  brandDetail: { fontSize: 14, color: '#FFFFFF' },
  divider: { height: 20, width: 1, backgroundColor: '#FFFFFF55', marginHorizontal: 2 },
  content: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 40, paddingTop: 26 },
  mobileContent: { flexDirection: 'column', justifyContent: 'center', gap: 0, paddingTop: 0, paddingBottom: 0 },
  intro: { flex: 1, alignSelf: 'stretch', paddingTop: 10, minHeight: 500 },
  headline: { fontSize: 36, lineHeight: 43, fontWeight: '700', color: '#FFFFFF', marginBottom: 14 },
  description: { fontSize: 14, lineHeight: 21, color: '#FFFFFF' },
  benefits: { gap: 10, marginTop: 27 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  benefitIcon: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#FFFFFF22', alignItems: 'center', justifyContent: 'center' },
  benefitText: { fontSize: 14, lineHeight: 20, color: '#FFFFFF', flexShrink: 1 },
  watermark: { position: 'absolute', top: 3, right: 110, opacity: 0.3, transform: [{ rotate: '12deg' }] },
  illustration: { width: '100%', maxWidth: 400, height: 222, alignSelf: 'flex-end', marginTop: -30, marginRight: -24 },
  card: { width: '42%', maxWidth: 470, paddingHorizontal: 36, paddingTop: 20, paddingBottom: 30, borderRadius: 22, backgroundColor: '#FFFFFFF5', boxShadow: '0px 12px 34px rgba(95, 40, 75, 0.10)' },
  mobileCard: { width: '100%', maxWidth: 454, paddingHorizontal: 24, paddingTop: 27, paddingBottom: 28 },
  cardHeading: { alignItems: 'center', gap: 12, marginBottom: 24 },
  cardTitle: { fontSize: 21, fontWeight: '800', color: '#B5161B', textAlign: 'center' },
  mobileTitle: { fontSize: 20 },
  badge: { borderRadius: 20, backgroundColor: '#FDE3E4', paddingHorizontal: 17, paddingVertical: 4, marginTop: -3 },
  badgeText: { color: '#BE161A', fontSize: 13, fontWeight: '500' },
  fields: { gap: 18 },
  field: { gap: 6 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { color: '#252529', fontSize: 13, fontWeight: '700' },
  input: { height: 42, borderRadius: 10, borderWidth: 1, borderColor: '#DCDDE4', paddingHorizontal: 16, fontSize: 14, color: '#24242B', backgroundColor: '#FFFFFF' },
  passwordBox: { flexDirection: 'row', alignItems: 'center', height: 42, borderRadius: 10, borderWidth: 1, borderColor: '#DCDDE4', backgroundColor: '#FFFFFF' },
  passwordInput: { flex: 1, minWidth: 0, height: '100%', paddingHorizontal: 16, fontSize: 14, color: '#24242B', borderRadius: 10 },
  eye: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  invalid: { borderColor: '#C51D24' },
  options: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 8, marginTop: 14, marginBottom: 14 },
  remember: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 44 },
  checkbox: { width: 16, height: 16, borderWidth: 1.5, borderColor: '#55585B', borderRadius: 3, justifyContent: 'center', alignItems: 'center' },
  checked: { backgroundColor: '#D92125', borderColor: '#D92125' },
  optionText: { fontSize: 12, color: '#333338', fontWeight: '500' },
  forgot: { minHeight: 44, justifyContent: 'center' },
  forgotText: { fontSize: 12, fontWeight: '600', color: '#D51D23' },
  message: { fontSize: 12, lineHeight: 18, color: '#B5161B', marginBottom: 12 },
  submit: { height: 46, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, borderRadius: 11, backgroundColor: '#DA2427' },
  submitActive: { opacity: 0.88 },
  submitText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});
