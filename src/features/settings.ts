export type PlatformFeeSettings = {
  platformFeeRate: number;
  revision: string;
  updatedAt: string | null;
  updatedByAccountId: string | null;
};

export const PLATFORM_FEE_PATH = '/admin/settings/platform-fee';
const validGuid = (value: unknown): value is string => typeof value === 'string'
  && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
  && value !== '00000000-0000-0000-0000-000000000000';
const validRate = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
  && value >= 0 && value <= 1 && Math.abs(value * 10000 - Math.round(value * 10000)) < 1e-7;

export function readPlatformFee(value: unknown): PlatformFeeSettings {
  const data = value as PlatformFeeSettings | null;
  if (!data || !validRate(data.platformFeeRate) || !validGuid(data.revision)
    || !(data.updatedAt === null || typeof data.updatedAt === 'string' && Number.isFinite(Date.parse(data.updatedAt)))
    || !(data.updatedByAccountId === null || validGuid(data.updatedByAccountId)))
    throw new Error('Không đọc được cấu hình phí sàn. Vui lòng tải lại.');
  return data;
}

export function feePercent(rate: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2, useGrouping: false }).format(rate * 100);
}

export function parseFeePercent(value: string): number {
  const input = value.trim();
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(input)) throw new Error('Nhập phí từ 0 đến 100%, tối đa 2 chữ số thập phân.');
  const [whole, fraction = ''] = input.replace(',', '.').split('.');
  const basisPoints = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(basisPoints) || basisPoints > 10000) throw new Error('Phí sàn phải nằm trong khoảng 0 đến 100%.');
  return basisPoints / 10000;
}

export function platformFeeInput(percent: string, current: PlatformFeeSettings) {
  const settings = readPlatformFee(current);
  return { platformFeeRate: parseFeePercent(percent), expectedRevision: settings.revision };
}
