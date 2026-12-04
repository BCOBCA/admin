export type RewardTemplateFormState = { code: string; name: string; discountType: string; discountValue: string; maxDiscount: string; minOrderAmount: string; minLevel: string; scope: string; targets: { brandId?: string | null; categoryId?: string | null; productId?: string | null }[]; updatedAt: string | null };
export function rewardTemplateRequest(form: RewardTemplateFormState, updating: boolean) {
  const discountValue = Number(form.discountValue),maxDiscount = form.maxDiscount.trim() ? Number(form.maxDiscount) : null,minOrderAmount = Number(form.minOrderAmount),minLevel = Number(form.minLevel);
  if (!form.code.trim() || !form.name.trim()) throw new Error('Nhập mã và tên mẫu voucher.');
  if (!['FIXED','PERCENT','SHIPPING'].includes(form.discountType) || !form.discountValue.trim() || !Number.isFinite(discountValue) || discountValue <= 0 || form.discountType === 'PERCENT' && discountValue > 100) throw new Error('Mệnh giá hoặc tỷ lệ giảm không hợp lệ.');
  if (form.discountType === 'PERCENT' && (maxDiscount === null || !Number.isFinite(maxDiscount) || maxDiscount <= 0)) throw new Error('Voucher phần trăm cần mức giảm tối đa để tính bộ quà.');
  if (!form.minOrderAmount.trim() || !Number.isFinite(minOrderAmount) || minOrderAmount < 0 || !Number.isInteger(minLevel) || minLevel < 1 || minLevel > 10) throw new Error('Điều kiện đơn hàng hoặc cấp thành viên không hợp lệ.');
  if (form.targets.length > 100 || form.scope !== 'ALL' && !form.targets.length) throw new Error('Chọn từ 1 đến 100 đối tượng thuộc phạm vi áp dụng.');
  if (updating && !form.updatedAt) throw new Error('Vui lòng tải lại mẫu voucher trước khi sửa.');
  return { code: form.code.trim().toUpperCase(),name: form.name.trim(),discountType: form.discountType,discountValue,maxDiscount: form.discountType === 'PERCENT' ? maxDiscount : null,minOrderAmount,minLevel,targets: form.scope === 'ALL' ? [] : form.targets,expectedUpdatedAt: updating ? form.updatedAt : null };
}
