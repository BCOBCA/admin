import type { RewardInput } from './referral-program';

export type InlineRewardForm = { name: string; discountType: 'FIXED' | 'PERCENT' | 'SHIPPING'; amount: string; maximum: string; minimum: string; quantity: string; days: string; minLevel: string };
export function inlineReward(form: InlineRewardForm, minimumReferrals: number): RewardInput {
  const amount = Number(form.amount), maximum = Number(form.maximum), minimum = Number(form.minimum), quantity = Number(form.quantity), days = Number(form.days), minLevel = Number(form.minLevel);
  const money = (value: number) => Number.isFinite(value) && value >= 0 && value <= 999999999999 && Math.abs(value*100-Math.round(value*100)) < .001;
  if (!form.name.trim() || form.name.trim().length > 1000) throw new Error('Nhập tên phần thưởng, tối đa 1.000 ký tự.');
  if (!money(amount) || amount <= 0 || !money(minimum) || form.discountType === 'PERCENT' && (amount > 100 || !money(maximum) || maximum <= 0)) throw new Error('Mệnh giá, mức giảm tối đa hoặc đơn tối thiểu không hợp lệ.');
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100 || !Number.isInteger(days) || days < 1 || days > 365 || !Number.isInteger(minLevel) || minLevel < 1 || minLevel > 10) throw new Error('Số lượng 1–100, hạn dùng 1–365 ngày và cấp thành viên 1–10.');
  return { voucherId: '00000000-0000-0000-0000-000000000000',isInline: true,name: form.name.trim(),discountType: form.discountType,discountValue: amount,maxDiscount: form.discountType === 'PERCENT' ? maximum : null,minOrderAmount: minimum,quantity,validDays: days,minLevel,minSuccessfulReferrals: minimumReferrals,value: form.discountType === 'PERCENT' ? maximum : amount };
}
