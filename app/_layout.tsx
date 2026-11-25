import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AdminShell } from '../src/components/AdminShell';
import { colors } from '../src/theme';

export default function RootLayout() {
  return <SafeAreaProvider><AdminShell><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} /></AdminShell></SafeAreaProvider>;
}
