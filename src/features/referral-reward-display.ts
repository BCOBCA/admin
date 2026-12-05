import type { RewardInput } from './referral-program';
const money = (value: number) => `${value.toLocaleString('vi-VN')}đ`;
export function referralRewardDisplay(reward: RewardInput) {
  const amount = reward.discountValue ?? reward.value;
  const discount = reward.discountType === 'PERCENT'
    ? `Giảm ${reward.discountValue ?? 0}% · tối đa ${reward.maxDiscount == null ? reward.value === undefined ? 'theo cấu hình' : money(reward.value) : money(reward.maxDiscount)}`
    : reward.discountType === 'SHIPPING' ? `Giảm phí vận chuyển ${amount === undefined ? 'theo cấu hình' : money(amount)}` : `Giảm ${amount === undefined ? 'theo cấu hình' : money(amount)}`;
  return { title: `${reward.quantity} × ${reward.name || 'Voucher đã cấu hình'}`,discount,terms: `Đơn từ ${reward.minOrderAmount === undefined ? 'theo cấu hình' : money(reward.minOrderAmount)} · Hạn ${reward.validDays} ngày từ ngày cấp${reward.minLevel === undefined ? '' : ` · Thành viên từ cấp ${reward.minLevel}`}` };
}
