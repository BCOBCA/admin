import { useState, type PropsWithChildren } from 'react';
import { Link, usePathname } from 'expo-router';
import { LogOut, Menu, X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { navigationItems } from '../navigation/items';
import { colors } from '../theme';
import { useSession } from '../auth/SessionProvider';

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return <View style={[styles.sidebar, onNavigate && styles.drawerSidebar]}>
    <Text style={styles.navHeading}>QUẢN LÝ HỆ THỐNG</Text>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.navList}>
      {navigationItems.map(({ href, label, Icon }) => {
        const active = pathname === href;
        return <Link key={href} href={href} asChild aria-current={active ? 'page' : undefined}>
          <Pressable accessibilityRole="link" accessibilityLabel={label} accessibilityState={{ selected: active }} onPress={onNavigate}
            style={StyleSheet.flatten([styles.navItem, onNavigate && styles.touchNavItem, active && styles.activeItem])}>
            <Icon size={17} strokeWidth={1.8} color={active ? colors.primary : colors.muted} aria-hidden />
            <Text style={[styles.navLabel, active && styles.activeLabel]}>{label}</Text>
          </Pressable>
        </Link>;
      })}
    </ScrollView>
    <Text style={styles.sidebarFooter}>BCOBCA Admin</Text>
  </View>;
}

export function AdminShell({ children }: PropsWithChildren) {
  const { logout } = useSession();
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const currentPage = navigationItems.find(item => item.href === pathname)?.label ?? 'Quản trị';
  return <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
    <View style={styles.header}>
      <View style={styles.headerBrand}>
        {!desktop && <Pressable accessibilityRole="button" accessibilityLabel="Mở menu quản trị" accessibilityState={{ expanded: menuOpen }} onPress={() => setMenuOpen(true)} style={styles.iconButton}><Menu size={23} color={colors.surface} /></Pressable>}
        <Text style={[styles.brand, !desktop && styles.mobileBrand]}>Báo chí Online BCA</Text>
        {desktop && <View style={styles.adminBadge}><Text style={styles.adminBadgeText}>Quản trị</Text></View>}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text accessibilityRole="header" numberOfLines={1} style={styles.pageTitle}>{currentPage}</Text><Pressable accessibilityRole="button" accessibilityLabel="Đăng xuất" onPress={() => void logout()} style={styles.iconButton}><LogOut size={19} color={colors.surface} /></Pressable></View>
    </View>
    <View style={styles.body}>
      {desktop && <Sidebar />}
      <View style={styles.content}>{children}</View>
    </View>
    <Modal visible={menuOpen && !desktop} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
      <View style={styles.drawerOverlay}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng nền menu quản trị" onPress={() => setMenuOpen(false)} style={styles.scrim} />
        <SafeAreaView accessibilityViewIsModal style={[styles.drawer, { width: Math.min(280, width - 48) }]} edges={['top', 'bottom']}>
          <View style={styles.drawerHeader}><Text style={styles.drawerTitle}>Quản trị</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng menu quản trị" onPress={() => setMenuOpen(false)} style={styles.iconButton}><X size={22} color={colors.text} /></Pressable></View>
          <Sidebar onNavigate={() => setMenuOpen(false)} />
        </SafeAreaView>
      </View>
    </Modal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary },
  header: { minHeight: 52, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: colors.primary },
  headerBrand: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 },
  brand: { fontSize: 18, fontWeight: '700', color: colors.surface, flexShrink: 1 },
  mobileBrand: { fontSize: 16 },
  adminBadge: { borderLeftWidth: 1, borderLeftColor: '#FFFFFF66', paddingLeft: 12 },
  adminBadgeText: { color: colors.surface, fontSize: 12 },
  pageTitle: { color: colors.surface, fontSize: 13, fontWeight: '600', flexShrink: 1 },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, flexDirection: 'row', backgroundColor: colors.background },
  sidebar: { width: 216, flexShrink: 0, backgroundColor: colors.surface, borderRightWidth: 1, borderRightColor: colors.border },
  drawerSidebar: { flex: 1, width: '100%' },
  navHeading: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 12, fontSize: 9, fontWeight: '700', letterSpacing: 0.8, color: colors.muted },
  navList: { paddingHorizontal: 10, paddingBottom: 12, gap: 3 },
  navItem: { minHeight: 38, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 6, borderLeftWidth: 2, borderLeftColor: 'transparent' },
  touchNavItem: { minHeight: 44 },
  activeItem: { backgroundColor: colors.primarySoft, borderLeftColor: colors.primary },
  navLabel: { fontSize: 12, fontWeight: '500', color: colors.text },
  activeLabel: { color: colors.primary, fontWeight: '700' },
  sidebarFooter: { padding: 18, borderTopWidth: 1, borderTopColor: colors.border, fontSize: 10, color: colors.muted },
  content: { flex: 1, minWidth: 0, backgroundColor: colors.background },
  drawerOverlay: { flex: 1, flexDirection: 'row', backgroundColor: '#00000066' },
  scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  drawer: { backgroundColor: colors.surface },
  drawerHeader: { minHeight: 52, paddingLeft: 18, paddingRight: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.border },
  drawerTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
});
