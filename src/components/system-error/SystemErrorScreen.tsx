import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { ErrorBoundaryProps } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { SystemErrorIllustration } from './SystemErrorIllustration';

// This fallback must render even when the app's providers fail.
export function SystemErrorScreen({ onRetry }: { onRetry: () => void | Promise<void> }) {
  const compact = useWindowDimensions().width < 600;
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  async function retry() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try { await onRetry(); }
    catch { /* Keep the recovery action available if retry also fails. */ }
    finally { pending.current = false; setBusy(false); }
  }
  return <ScrollView style={s.page} contentContainerStyle={s.container}>
    <View style={s.content}>
      <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ width: '100%', maxWidth: 480, aspectRatio: 480 / 250, marginBottom: compact ? 24 : 32 }}><SystemErrorIllustration /></View>
      <Text accessibilityRole="header" aria-level={1} style={[s.title, compact && s.mobileTitle]}>Hệ thống đang gặp sự cố nghiêm trọng</Text>
      <Text accessibilityRole="alert" style={s.description}>Rất tiếc, đã xảy ra lỗi khiến hệ thống tạm thời không thể hoạt động. Vui lòng thử lại sau ít phút.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Thử lại" accessibilityState={{ disabled: busy, busy }} disabled={busy} onPress={retry} style={({ pressed }) => [s.button, { opacity: busy ? 0.65 : pressed ? 0.8 : 1 }]}>
        {busy ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Svg width={20} height={20} viewBox="0 0 24 24" aria-hidden={true}><Path d="M20 7v5h-5M20 12a8 8 0 1 0-2.3 5.7M20 7l-3-3" fill="none" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></Svg>}
        <Text style={s.buttonText}>{busy ? 'Đang thử lại…' : 'Thử lại'}</Text>
      </Pressable>
    </View>
  </ScrollView>;
}

export function SystemErrorBoundary({ retry }: ErrorBoundaryProps) {
  return <SystemErrorScreen onRetry={retry} />;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#FCFCFE' },
  container: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 40 },
  content: { width: '100%', maxWidth: 720, alignItems: 'center' },
  title: { color: '#20232B', fontSize: 28, lineHeight: 38, fontWeight: '800', textAlign: 'center', maxWidth: 700 },
  mobileTitle: { fontSize: 23, lineHeight: 32 },
  description: { color: '#646B79', fontSize: 15, lineHeight: 24, textAlign: 'center', maxWidth: 560, marginTop: 12 },
  button: { minHeight: 46, minWidth: 184, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10, backgroundColor: '#C72D38', marginTop: 26 },
  buttonText: { color: '#FFFFFF', fontSize: 15, lineHeight: 22, fontWeight: '700' },
});
