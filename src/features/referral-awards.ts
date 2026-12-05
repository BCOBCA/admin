import type { ManagementGrant } from './referral-management';
export type AwardPeriod = { id: string; month: string; periodType: 'MONTHLY_TOP' | 'ANNUAL_RANK'; status: string; revision: number; policyVersion: number | null };
export type AwardPreview = { periodId: string; month: string; periodType: string; revision: number; status: string; grantCount: number; recipientCount: number; totalValue: number; approvedGrantCount: number; awaitingApprovalCount: number; grants: (ManagementGrant & { approvedAt?: string | null; approvedByAccountId?: string | null })[] };
function nonnegative(value: unknown) { return typeof value === 'number' && Number.isFinite(value) && value >= 0; }
function integer(value: unknown) { return nonnegative(value) && Number.isInteger(value); }
export function readAwardPeriods(value: unknown): AwardPeriod[] {
  if (!Array.isArray(value) || value.some(row => !row || typeof row.id !== 'string' || typeof row.month !== 'string' || !['MONTHLY_TOP','ANNUAL_RANK'].includes(row.periodType) || row.status !== 'CLOSED' || !integer(row.revision))) throw new Error('Không tải được danh sách kỳ đã tổng kết.');
  return value as AwardPeriod[];
}
export function readAwardPreview(value: unknown): AwardPreview {
  const data = value as AwardPreview | null;
  if (!data || typeof data.periodId !== 'string' || typeof data.month !== 'string' || typeof data.status !== 'string' || !['MONTHLY_TOP','ANNUAL_RANK'].includes(data.periodType) || !integer(data.revision) || !integer(data.grantCount) || !integer(data.recipientCount) || !integer(data.approvedGrantCount) || !integer(data.awaitingApprovalCount) || !nonnegative(data.totalValue) || !Array.isArray(data.grants)) throw new Error('Dữ liệu xem trước trao thưởng không hợp lệ.');
  if (data.grants.length !== data.grantCount || data.recipientCount > data.grantCount || data.approvedGrantCount+data.awaitingApprovalCount > data.grantCount || new Set(data.grants.map(grant => grant?.id)).size !== data.grants.length || data.grants.some(grant => !grant || typeof grant.id !== 'string' || typeof grant.displayName !== 'string' || typeof grant.status !== 'string' || !integer(grant.quantity) || !nonnegative(grant.totalValue ?? grant.quantity*grant.value))) throw new Error('Chưa tải đủ danh sách trao thưởng. Vui lòng tải lại trước khi xác nhận.');
  if (Math.abs(data.grants.reduce((sum,grant) => sum+(grant.totalValue ?? grant.quantity*grant.value),0)-data.totalValue) > .01) throw new Error('Tổng giá trị trao thưởng chưa khớp danh sách. Vui lòng tải lại.');
  return data;
}
export function awardApprovalRequest(preview: AwardPreview) {
  readAwardPreview(preview);
  if (preview.status !== 'CLOSED' || preview.grantCount < 1 || preview.awaitingApprovalCount < 1) throw new Error('Kỳ này chưa có phần thưởng đang chờ xác nhận trao.');
  return { periodId: preview.periodId,expectedRevision: preview.revision,expectedGrantCount: preview.grantCount,expectedTotalValue: preview.totalValue };
}
