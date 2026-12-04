import { Gift, Headphones, LayoutDashboard, Link2, MessageSquareWarning, Package, Store, TicketPercent, Trophy, Users, Wallet } from 'lucide-react-native';

export const navigationItems = [
  { href: '/', label: 'Tổng quan', Icon: LayoutDashboard },
  { href: '/stores', label: 'Cửa hàng', Icon: Store },
  { href: '/users', label: 'Người dùng', Icon: Users },
  { href: '/products', label: 'Sản phẩm', Icon: Package },
  { href: '/complaints', label: 'Khiếu nại', Icon: MessageSquareWarning },
  { href: '/support', label: 'Hỗ trợ', Icon: Headphones },
  { href: '/vouchers', label: 'Voucher', Icon: TicketPercent },
  { href: '/finance', label: 'Tài chính', Icon: Wallet },
  { href: '/referrals', label: 'Giới thiệu bạn bè', Icon: Trophy },
  { href: '/affiliate', label: 'Affiliate sản phẩm', Icon: Link2 },
  { href: '/affiliate-sponsorships', label: 'Tài trợ Affiliate', Icon: Gift },
] as const;
