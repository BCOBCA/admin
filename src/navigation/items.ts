import { ArrowDownToLine, Headphones, Image, LayoutDashboard, Link2, MessageSquareWarning, Package, Settings, Store, TicketPercent, Trophy, Users, Wallet } from 'lucide-react-native';

export const navigationItems = [
  { href: '/', label: 'Tổng quan', Icon: LayoutDashboard },
  { href: '/stores', label: 'Cửa hàng', Icon: Store },
  { href: '/users', label: 'Người dùng', Icon: Users },
  { href: '/products', label: 'Sản phẩm', Icon: Package },
  { href: '/complaints', label: 'Khiếu nại', Icon: MessageSquareWarning },
  { href: '/support', label: 'Hỗ trợ', Icon: Headphones },
  { href: '/vouchers', label: 'Voucher', Icon: TicketPercent },
  { href: '/banners', label: 'Banner', Icon: Image },
  { href: '/finance', label: 'Tài chính', Icon: Wallet },
  { href: '/platform-wallet', label: 'Ví sàn', Icon: Wallet },
  { href: '/withdrawals', label: 'Yêu cầu rút tiền', Icon: ArrowDownToLine },
  { href: '/referrals', label: 'Giới thiệu bạn bè', Icon: Trophy },
  { href: '/affiliate', label: 'Affiliate sản phẩm', Icon: Link2 },
  { href: '/settings', label: 'Cài đặt', Icon: Settings },
] as const;
