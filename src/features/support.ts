import type { DateRange } from './dashboard';

export type SupportRequest = { id: string; subject: string; content: string; status: 'OPEN' | 'RESOLVED'; adminResponse: string; createdAt: string };
export type SupportPage = { items: SupportRequest[]; page: number; pageSize: number; totalItems: number; summary: { total: number; open: number; resolved: number }; subjects: string[] };
export type SupportFilters = { search: string; subject: string; status: 'all' | 'OPEN' | 'RESOLVED'; page: number; pageSize: number };
export const initialSupportFilters: SupportFilters = { search: '', subject: '', status: 'all', page: 1, pageSize: 10 };
export const feedbackCode = (id: string) => `#HT-${id.slice(0, 8).toUpperCase()}`;
export const supportStatus = (status: SupportRequest['status']) => status === 'RESOLVED' ? 'Đã phản hồi' : 'Chưa xử lý';
export function supportQuery(filters: SupportFilters, range: DateRange | null) {
  return new URLSearchParams(Object.entries({ ...filters, ...(range ?? {}) }).filter(([, value]) => value !== '').map(([key, value]) => [key, String(value)])).toString();
}
export function replyError(value: string) {
  return !value.trim() ? 'Vui lòng nhập nội dung phản hồi.' : value.length > 10000 ? 'Phản hồi tối đa 10.000 ký tự.' : '';
}
export type SupportAttachment = { name: string; url: string; image: boolean };
export function parseSupportContent(content: string) {
  let message = content;
  const links: string[] = [];
  const attachments: SupportAttachment[] = [];
  const suffix = /\r?\n\r?\n(?:Tệp đính kèm: ([^\r\n]+)\r?\n|Liên kết minh họa: )(https?:\/\/[^\s]+)\s*$/;
  for (let match = suffix.exec(message); match; match = suffix.exec(message)) {
    try {
      const url = new URL(match[2]);
      if (url.username || url.password || !['http:', 'https:'].includes(url.protocol)) break;
      if (match[1]) attachments.unshift({ name: match[1].trim(), url: url.href, image: /\.(?:jpe?g|png|webp|gif|avif)$/i.test(url.pathname) || /\.(?:jpe?g|png|webp|gif|avif)$/i.test(match[1]) });
      else links.unshift(url.href);
      message = message.slice(0, match.index);
    } catch { break; }
  }
  return { message: message.trim(), links, attachments };
}
const count = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;
export function decodeSupportPage(value: unknown): SupportPage {
  const p = value as SupportPage | null;
  if (!p || !count(p.page) || p.page < 1 || ![10, 20, 50].includes(p.pageSize) || !count(p.totalItems)
    || p.page > Math.max(1, Math.ceil(p.totalItems / p.pageSize)) || !p.summary || ![p.summary.total, p.summary.open, p.summary.resolved].every(count)
    || p.summary.total !== p.summary.open + p.summary.resolved || !Array.isArray(p.subjects) || !p.subjects.every(subject => typeof subject === 'string')
    || !Array.isArray(p.items) || p.items.length > p.pageSize || p.items.length > p.totalItems
    || !p.items.every(row => row && ['id', 'subject', 'content', 'adminResponse', 'createdAt'].every(key => typeof row[key as 'id'] === 'string')
      && !!row.id && ['OPEN', 'RESOLVED'].includes(row.status) && Number.isFinite(Date.parse(row.createdAt))))
    throw new Error('Dữ liệu hỗ trợ không hợp lệ. Vui lòng thử lại.');
  return p;
}
