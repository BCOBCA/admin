import { Stack, usePathname } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ActivityIndicator, Text, View } from 'react-native';
import { SessionProvider, useSession } from '../src/auth/SessionProvider';
import { AdminShell } from '../src/components/AdminShell';
import { navigationItems } from '../src/navigation/items';
import { colors } from '../src/theme';

function SessionRoutes() {
  const pathname = usePathname();
  const { user, ready } = useSession();
  if (!ready) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: colors.background }}><ActivityIndicator color={colors.primary} /><Text accessibilityLiveRegion="polite">Đang khôi phục phiên đăng nhập…</Text></View>;
  const content = <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
    <Stack.Protected guard={!user}><Stack.Screen name="login" /></Stack.Protected>
    <Stack.Protected guard={!!user}>{navigationItems.map(item => <Stack.Screen key={item.href} name={item.href === '/' ? 'index' : item.href.slice(1)} />)}<Stack.Screen name="finance/[section]" /><Stack.Screen name="ghn-reconciliation" /><Stack.Screen name="orders" /><Stack.Screen name="reviews" /><Stack.Screen name="products/[id]" /><Stack.Screen name="stores/[storeId]/products/[id]" /><Stack.Screen name="stores/[storeId]/orders/[id]" /><Stack.Screen name="referrals/[id]" /><Stack.Screen name="referrals/[id]/invited/[referralId]" /><Stack.Screen name="users/[id]" /><Stack.Screen name="users/[id]/orders/[orderId]" /></Stack.Protected>
  </Stack>;
  return user && pathname !== '/login' ? <AdminShell>{content}</AdminShell> : content;
}

export default function RootLayout() {
  return <SafeAreaProvider><SessionProvider><SessionRoutes /></SessionProvider></SafeAreaProvider>;
}

export { SystemErrorBoundary as ErrorBoundary } from '../src/components/system-error/SystemErrorScreen';
