import { Fragment, useState, type PropsWithChildren } from 'react';
import { Link, useGlobalSearchParams, usePathname } from 'expo-router';
import { ChevronDown, LogOut, Menu, UserRound, X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { navigationItems } from '../navigation/items';
import { colors } from '../theme';
import { financeTabs } from '../features/finance';
import { useSession } from '../auth/SessionProvider';

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const params=useGlobalSearchParams<{view?:string}>();
  return <View style={[styles.sidebar, onNavigate && styles.drawerSidebar]}>
    <Text style={styles.navHeading}>QUẢN LÝ HỆ THỐNG</Text>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.navList}>
      {navigationItems.map(({ href, label, Icon }) => {
        const active = pathname === href || href !== '/' && pathname.startsWith(`${href}/`);
        return <Fragment key={href}><Link href={href} asChild aria-current={active ? 'page' : undefined}>
          <Pressable accessibilityRole="link" accessibilityLabel={label} accessibilityState={{ selected: active }} onPress={onNavigate}
            style={StyleSheet.flatten([styles.navItem, onNavigate && styles.touchNavItem, active && styles.activeItem])}>
            <Icon size={17} strokeWidth={1.8} color={active ? colors.primary : colors.muted} aria-hidden />
            <Text style={[styles.navLabel, active && styles.activeLabel]}>{label}</Text>
          </Pressable>
        </Link>{href==='/finance'&&active&&<View style={{paddingLeft:26,paddingBottom:8,gap:2}}>{financeTabs.map(tab=>{const selected=(params.view??'OVERVIEW')===tab.key||(params.view==='SETTLEMENTS'&&tab.key==='STORES');return <Link key={tab.key} href={{pathname:'/finance',params:{...params,view:tab.key,section:'',status:'ALL'}}} asChild><Pressable accessibilityRole="link" accessibilityLabel={tab.label} accessibilityState={{selected}} onPress={onNavigate} style={{paddingVertical:9,paddingHorizontal:10,borderRadius:6,backgroundColor:selected?colors.primarySoft:'transparent'}}><Text style={{fontSize:11,lineHeight:17,color:selected?colors.primary:colors.muted,fontWeight:selected?'600':'400'}}>{tab.label}</Text></Pressable></Link>;})}</View>}</Fragment>;
      })}
    </ScrollView>
    <Text style={styles.sidebarFooter}>BCOBCA Admin</Text>
  </View>;
}

export function AdminShell({ children }: PropsWithChildren) {
  const { user, logout } = useSession();
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const pathname = usePathname();
  const currentPage = navigationItems.find(item => item.href === pathname || item.href !== '/' && pathname.startsWith(`${item.href}/`))?.label ?? 'Quản trị';
  return <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
    <View style={styles.header}>
      <View style={styles.headerBrand}>
        {!desktop && <Pressable accessibilityRole="button" accessibilityLabel="Mở menu quản trị" accessibilityState={{ expanded: menuOpen }} onPress={() => setMenuOpen(true)} style={styles.iconButton}><Menu size={23} color={colors.primary} /></Pressable>}
        <Text style={[styles.brand, !desktop && styles.mobileBrand]}>{width < 600 ? 'BCA Admin' : 'Báo chí Online BCA'}</Text>
        {desktop && <View style={styles.adminBadge}><Text style={styles.adminBadgeText}>Quản trị</Text></View>}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Mở menu tài khoản quản trị" accessibilityState={{ expanded: accountOpen }} onPress={() => setAccountOpen(true)} style={styles.accountButton}>
        <View style={styles.avatar}><UserRound size={18} color="#FFFFFF" /></View>{width >= 600 && <View style={styles.accountInfo}><Text numberOfLines={1} style={styles.accountName}>{user?.fullName || 'Admin'}</Text><Text style={styles.accountRole}>{user?.roles.includes('SuperAdmin') ? 'Super Admin' : 'Quản trị viên'}</Text></View>}<ChevronDown size={14} color={colors.muted} />
      </Pressable>
    </View>
    <Modal visible={accountOpen} transparent animationType="fade" onRequestClose={() => setAccountOpen(false)}><View style={styles.accountOverlay}><Pressable accessibilityRole="button" accessibilityLabel="Đóng menu tài khoản" onPress={() => setAccountOpen(false)} style={StyleSheet.absoluteFill} /><View accessibilityViewIsModal style={styles.accountMenu}><Text style={styles.accountMenuName}>{user?.fullName || 'Admin'}</Text><Text style={styles.accountMenuPage}>{currentPage}</Text><Pressable accessibilityRole="button" accessibilityLabel="Đăng xuất" onPress={() => { setAccountOpen(false); void logout(); }} style={styles.logout}><LogOut size={17} color={colors.primary} /><Text style={styles.logoutText}>Đăng xuất</Text></Pressable></View></View></Modal>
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
  root: { flex: 1, backgroundColor: colors.surface },
  header: { minHeight: 60, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: '#EEEBF1' },
  headerBrand: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 },
  brand: { fontSize: 18, fontWeight: '700', color: colors.primary, flexShrink: 1 },
  mobileBrand: { fontSize: 16 },
  adminBadge: { borderLeftWidth: 1, borderLeftColor: colors.border, paddingLeft: 12 },
  adminBadgeText: { color: colors.muted, fontSize: 12 },
  accountButton: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#DE333C', borderWidth: 3, borderColor: '#FBE3E6', alignItems: 'center', justifyContent: 'center' },
  accountInfo: { gap: 3, maxWidth: 150 },
  accountName: { fontSize: 12, fontWeight: '600', color: colors.text },
  accountRole: { fontSize: 10, color: colors.muted },
  accountOverlay: { flex: 1, backgroundColor: '#18132109', alignItems: 'flex-end', paddingTop: 56, paddingRight: 20 },
  accountMenu: { width: 230, padding: 16, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, boxShadow: '0px 8px 28px rgba(36, 22, 44, 0.12)' },
  accountMenuName: { fontSize: 14, fontWeight: '600', color: colors.text },
  accountMenuPage: { fontSize: 11, color: colors.muted, marginTop: 5, marginBottom: 12 },
  logout: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 44, borderTopWidth: 1, borderTopColor: colors.border },
  logoutText: { fontSize: 13, color: colors.primary },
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
