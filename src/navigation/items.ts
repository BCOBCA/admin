import { Headphones, LayoutDashboard, Link2, Package, ReceiptText, Star, Store, TicketPercent, Users, Wallet } from 'lucide-react-native';

export const navigationItems = [
  { href: '/', label: 'Tổng quan', Icon: LayoutDashboard },
  { href: '/stores', label: 'Cửa hàng', Icon: Store },
  { href: '/users', label: 'Người dùng', Icon: Users },
  { href: '/products', label: 'Sản phẩm', Icon: Package },
  { href: '/orders', label: 'Đơn hàng', Icon: ReceiptText },
  { href: '/reviews', label: 'Đánh giá', Icon: Star },
  { href: '/support', label: 'Hỗ trợ', Icon: Headphones },
  { href: '/vouchers', label: 'Voucher', Icon: TicketPercent },
  { href: '/finance', label: 'Tài chính', Icon: Wallet },
  { href: '/affiliate', label: 'Affiliate', Icon: Link2 },
] as const;
