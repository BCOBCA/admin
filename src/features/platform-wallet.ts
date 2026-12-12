export type WalletBank = { bankName: string; accountNumber: string; accountHolder: string };
export type WalletRow = { id: string; type: string; description: string; reference: string; amount: number; cashDelta: number; heldDelta: number; status: string; createdAt: string; isReversed?:boolean; verifiedRecovery?:number };
export type WalletHold = { id: string; kind: string; label: string; amount: number; reference: string };
export type WalletRequest = { id: string; kind: string; amount: number; status: string; note: string; bank: WalletBank; transferReference: string; createdAt: string; completedAt: string | null };
export type WalletDay = { date: string; income: number; cost: number };
export type WalletFunding={id:string;kind:string;label:string};
export type PlatformWallet = { cashAvailable?:number;funding?:WalletFunding[];available: number; held: number; total: number; pendingIncome: number; updatedAt: string; bank: WalletBank; period: { income: number; cost: number; net: number; topups: number; withdrawals: number }; daily: WalletDay[]; holds: WalletHold[]; recent: WalletRow[]; requests: WalletRequest[]; notices: string[] };
export type WalletHistory = { items: WalletRow[]; page: number; pageSize: number; totalItems: number };
export const walletTypeLabels: Record<string, string> = { CASH_RECEIPT:'Đối chiếu tiền thực nhận',REVERSAL:'Điều chỉnh đảo',INCOME: 'Thu nhập', COST: 'Chi phí', TOPUP: 'Nạp tiền', WITHDRAW: 'Rút tiền', EXPENSE: 'Chi khác', HOLD: 'Tạm giữ', RELEASE: 'Giải phóng' };
export const holdLabels: Record<string, string> = { VOUCHER: 'Voucher', SHIPPING: 'Vận chuyển sàn chịu', AFFILIATE: 'Affiliate sàn tài trợ', WITHDRAW: 'Yêu cầu rút', EXPENSE: 'Chi chờ xác nhận' };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const text = (v: unknown): v is string => typeof v === 'string';
const date = (v: unknown) => text(v) && Number.isFinite(Date.parse(v));
const bank = (v: unknown) => object(v) && ['bankName', 'accountNumber', 'accountHolder'].every(k => text(v[k]));
const row = (v: unknown) => object(v) && ['id', 'type', 'description', 'reference', 'status'].every(k => text(v[k])) && ['amount', 'cashDelta', 'heldDelta'].every(k => finite(v[k])) && date(v.createdAt);
export function readPlatformWallet(value: unknown): PlatformWallet {
  if (!object(value) || !['available', 'held', 'total', 'pendingIncome'].every(k => finite(value[k])) || !date(value.updatedAt) || !bank(value.bank)
    || Math.abs((value.available as number) + (value.held as number) - (value.total as number)) > .01
    || !object(value.period) || !['income', 'cost', 'net', 'topups', 'withdrawals'].every(k => finite((value.period as Record<string, unknown>)[k]))
    || !Array.isArray(value.daily) || !value.daily.every(d => object(d) && date(d.date) && finite(d.income) && finite(d.cost))
    || !Array.isArray(value.holds) || !value.holds.every(h => object(h) && ['id', 'kind', 'label', 'reference'].every(k => text(h[k])) && finite(h.amount))
    || !Array.isArray(value.recent) || !value.recent.every(row) || !Array.isArray(value.requests) || !value.requests.every(r => object(r) && ['id', 'kind', 'status', 'note', 'transferReference'].every(k => text(r[k])) && finite(r.amount) && bank(r.bank) && date(r.createdAt))
    || !Array.isArray(value.notices) || !value.notices.every(text)) throw new Error('Dữ liệu ví sàn không hợp lệ. Vui lòng tải lại.');
  return value as PlatformWallet;
}
export function readWalletHistory(value: unknown): WalletHistory {
  if (!object(value) || !Array.isArray(value.items) || !value.items.every(row) || !['page', 'pageSize', 'totalItems'].every(k => Number.isInteger(value[k])) || (value.page as number) < 1 || (value.pageSize as number) < 1 || (value.totalItems as number) < 0)
    throw new Error('Dữ liệu lịch sử ví không hợp lệ.');
  return value as WalletHistory;
}
export function validateWalletAmount(value: string): string {
  return /^\d+$/.test(value.trim()) && Number(value) > 0 && Number(value) <= 1e12 ? '' : 'Nhập số tiền nguyên từ 1 đến 1.000.000.000.000đ.';
}
export function estimateVoucherBudget(kind: string, value: string, maximum: string, capacity: string): number | null {
  const unit = kind === 'PERCENT' ? Number(maximum) : kind === 'SHIPPING' && Number(maximum) > 0 ? Math.min(Number(value), Number(maximum)) : Number(value);
  const count = Number(capacity), amount = unit * count;
  return Number.isInteger(unit) && unit > 0 && Number.isInteger(count) && count > 0 && Number.isSafeInteger(amount) ? amount : null;
}
