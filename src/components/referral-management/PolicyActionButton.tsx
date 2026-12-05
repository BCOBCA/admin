import { createElement, useState } from 'react';
import { Platform, Pressable, Text } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { colors } from '../../theme';

export function PolicyActionButton({ title, icon: Icon, onPress, label, primary = false, danger = false, disabled = false }: {
  title: string;
  icon: LucideIcon;
  onPress: () => void;
  label?: string;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const filled = primary && !!label;
  const color = filled ? '#FFF' : primary || danger ? colors.primary : colors.muted;
  const button = <Pressable accessibilityRole="button" accessibilityLabel={title}
    accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => ({
      minHeight: 32, minWidth: 32, paddingHorizontal: 8, maxWidth: '100%',
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
      borderRadius: 6,
      backgroundColor: filled ? colors.primary : hovered || focused || pressed ? colors.primarySoft : 'transparent',
      boxShadow: focused ? `0 0 0 2px ${colors.primary}` : 'none',
      opacity: disabled ? .45 : pressed ? .8 : 1,
    })}>
    <Icon size={15} color={color} aria-hidden />
    <Text style={{ color, fontSize: 11, lineHeight: 16, fontWeight: '500', flexShrink: 1 }}>{label ?? title}</Text>
  </Pressable>;
  // Native browser tooltip supplements the accessible name without crowding the toolbar.
  return Platform.OS === 'web'
    ? createElement('span', { title, style: { display: 'inline-flex', maxWidth: '100%' } }, button)
    : button;
}
