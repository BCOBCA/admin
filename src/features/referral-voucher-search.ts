import { readProgramPage } from './referral-program.ts';
import type { RewardVoucherOption } from '../components/programs/ReferralRankBundleEditor';

export function voucherSearchPath(search: string, page: number, privateOnly = true) {
  const query = new URLSearchParams({ search: search.trim(), page: String(Math.max(1, Math.trunc(page) || 1)), pageSize: '20', privateOnly: String(privateOnly) });
  return `/admin/referral-reward-templates/search?${query}`;
}
export function readVoucherOption(value: unknown): RewardVoucherOption {
  const row = value as RewardVoucherOption | null;
  if (!row || typeof row.id !== 'string' || typeof row.code !== 'string' || typeof row.name !== 'string' || typeof row.value !== 'number' || !Number.isFinite(row.value) || typeof row.minOrderAmount !== 'number') throw new Error('Dữ liệu mẫu voucher không hợp lệ.');
  return row;
}
export function readVoucherSearch(value: unknown) {
  const page = readProgramPage<RewardVoucherOption>(value);
  if (page.pageSize > 50 || !Number.isInteger(page.totalItems) || !Number.isInteger(page.totalPages)) throw new Error('Dữ liệu tìm voucher không hợp lệ.');
  page.items.forEach(readVoucherOption);
  return page;
}
