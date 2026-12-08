export type Banner = { id: string; imageUrl: string; targetUrl: string; startsAt: string; endsAt: string; isActive: boolean };
export type BannerPage = { items: Banner[]; page: number; pageSize: number; totalItems: number; totalPages: number };
export type BannerDraft = Omit<Banner, 'id'>;

function httpUrl(value: string, optional = false) {
  value = value.trim();
  if (!value && optional) return '';
  try { const url = new URL(value); if (value.length <= 2000 && ['http:', 'https:'].includes(url.protocol) && url.hostname) return value; } catch { /* Show the field validation below. */ }
  throw new Error('Nhập đường dẫn HTTP hoặc HTTPS hợp lệ.');
}

function vietnamInput(value: number) {
  const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(value);
  return parts.replace(' ', 'T');
}
export function newBannerDraft(now = Date.now()): BannerDraft {
  return { imageUrl: '', targetUrl: '', startsAt: vietnamInput(now), endsAt: vietnamInput(now + 30 * 86400000), isActive: true };
}
function scheduleDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new Error('Nhập ngày giờ hợp lệ.');
  const time = Date.parse(`${value}:00+07:00`);
  if (!Number.isFinite(time) || vietnamInput(time) !== value) throw new Error('Nhập ngày giờ hợp lệ.');
  return new Date(time).toISOString();
}
export function bannerInput(draft: BannerDraft) {
  if (!draft.imageUrl.trim()) throw new Error('Chọn ảnh hoặc nhập đường dẫn ảnh banner.');
  const imageUrl = httpUrl(draft.imageUrl), targetUrl = httpUrl(draft.targetUrl, true);
  const startsAt = scheduleDate(draft.startsAt), endsAt = scheduleDate(draft.endsAt);
  if (Date.parse(endsAt) <= Date.parse(startsAt)) throw new Error('Thời gian kết thúc phải sau thời gian bắt đầu.');
  return { imageUrl, targetUrl, startsAt, endsAt, isActive: draft.isActive };
}
export function bannerStatus(banner: Banner, now = Date.now()) {
  return !banner.isActive ? 'inactive' : Date.parse(banner.endsAt) <= now ? 'expired' : Date.parse(banner.startsAt) > now ? 'scheduled' : 'active';
}
export const bannerStatusLabels = { active: 'Đang hiển thị', scheduled: 'Chờ hiển thị', expired: 'Đã hết hạn', inactive: 'Đã tắt' };

export function readBanners(value: unknown): BannerPage {
  const data = value as BannerPage | null;
  if (!data || !Array.isArray(data.items) || !Number.isInteger(data.page) || data.page < 1 || !Number.isInteger(data.pageSize) || data.pageSize < 1
    || !Number.isInteger(data.totalItems) || data.totalItems < 0 || !Number.isInteger(data.totalPages) || data.totalPages < 0
    || !data.items.every(b => b && typeof b.id === 'string' && !!b.id && typeof b.imageUrl === 'string' && typeof b.targetUrl === 'string'
      && typeof b.startsAt === 'string' && Number.isFinite(Date.parse(b.startsAt)) && typeof b.endsAt === 'string' && Number.isFinite(Date.parse(b.endsAt)) && typeof b.isActive === 'boolean')) throw new Error('Dữ liệu banner không hợp lệ.');
  return data;
}
export function imageUpload(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size <= 0 || file.size > 5242880) throw new Error('Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB.');
  const form = new FormData(); form.append('file', file); return form;
}
export function readUploadedImage(value: unknown) {
  const data = value as { url?: unknown } | null;
  if (!data || typeof data.url !== 'string') throw new Error('Không nhận được đường dẫn ảnh đã tải.');
  return httpUrl(data.url);
}
