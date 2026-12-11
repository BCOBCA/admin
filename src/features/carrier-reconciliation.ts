import { vietnamDateTimeInput, vietnamInputToInstant } from './shipping-liability.ts';

export type CarrierKind = 'cod' | 'fee';
export type CarrierRow = { id: string; orderId?: string | null; storeId?: string | null; code: string; type: string; amount: number; secondaryAmount: number; status: string; createdAt: string; storeName: string; reference: string; reason: string };
export type CarrierRows = { items: CarrierRow[]; page: number; pageSize: number; totalItems: number };
export type CarrierProof = { fileName: string; contentType: string; content: string };
export type CarrierDraft = { kind: CarrierKind; from: string; to: string; amount: string; at: string; bankReference: string; note: string; verified: boolean; evidence?: CarrierProof };
export type CarrierAttempt = { kind: CarrierKind; mode?: 'period'; body: Record<string, unknown> & { id: string; amount: number } };
export type CarrierStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export type CarrierPeriod = { openingCod: number; collectedCod: number; receivedCod: number; legacyCodOffset: number; closingCod: number; openingFees: number; chargedFees: number; paidFees: number; legacyFeeOffset: number; closingFees: number };
export type CarrierMonthly = {
  currentMonth: string; closedMonth: string | null; nextCloseMonth: string | null;
  snapshotCod: number; snapshotFees: number; settledCod: number; settledFees: number;
  closedCod: number; closedFees: number; pendingCod: number; pendingFees: number;
  currentCod: number; currentFees: number; totalCod: number; totalFees: number;
  nextSnapshotCod: number; nextSnapshotFees: number; carryCod: number; carryFees: number;
  closings: { month: string; codBalance: number; feeBalance: number; closedAt: string }[];
};
export function carrierRecordingHint(data:Pick<CarrierMonthly,'closedMonth'|'nextCloseMonth'|'closedCod'|'closedFees'|'pendingCod'|'pendingFees'|'currentCod'|'currentFees'>|undefined,kind:CarrierKind):string|null{
  if(!data)return null;
  const cod=kind==='cod',closed=cod?data.closedCod:data.closedFees,unclosed=cod?data.pendingCod+data.currentCod:data.pendingFees+data.currentFees;
  if(closed>0&&data.closedMonth)return null;
  if(closed+unclosed<=0)return cod?'Không có công nợ COD cần ghi nhận. Thanh toán online không thuộc khoản GHN thu hộ.':'Không còn phí ship cần thanh toán cho GHN.';
  if(data.nextCloseMonth&&(cod?data.pendingCod:data.pendingFees)>0)return `Khoản ${cod?'COD':'phí ship'} còn lại chưa chốt. Bấm “Chốt tháng ${data.nextCloseMonth.slice(5,7)}/${data.nextCloseMonth.slice(0,4)}” bên dưới trước khi ghi nhận.`;
  if(!data.closedMonth)return 'Chưa có kỳ GHN đã chốt. Phát sinh tháng hiện tại được chốt vào tháng sau.';
  if(unclosed>0)return `Chỉ còn ${cod?'COD':'phí ship'} chưa chốt. Khoản này chưa thể ghi nhận thanh toán; phát sinh tháng hiện tại được chốt vào tháng sau.`;
  return cod?'Không còn nợ COD của kỳ đã chốt để ghi nhận.':'Không còn phí ship của kỳ đã chốt cần thanh toán.';
}
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
export const carrierToday = (now = new Date()) => vietnamDateTimeInput(now).slice(0, 10);

function day(value: string) {
  const parsed = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '2000-01-01' || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) throw new Error('Ngày không hợp lệ, nhập theo dạng YYYY-MM-DD.');
  return parsed.getTime();
}
export function settlementRange(now = new Date()) {
  const first = new Date(`${carrierToday(now).slice(0, 7)}-01T00:00:00Z`);
  const last = new Date(first.getTime() - 86400000).toISOString().slice(0, 10);
  return { from: `${last.slice(0, 7)}-01`, to: last };
}
export function closedCarrierRange(month: string) {
  day(month);
  if (!month.endsWith('-01')) throw new Error('Kỳ GHN phải bắt đầu từ ngày đầu tháng.');
  const next = new Date(`${month}T00:00:00Z`); next.setUTCMonth(next.getUTCMonth() + 1);
  return { from: month, to: new Date(next.getTime() - 86400000).toISOString().slice(0, 10) };
}
export function buildCarrierClosing(month: string, expectedClosedMonth: string | null, expectedCodBalance: number, expectedFeeBalance: number, now = new Date()) {
  closedCarrierRange(month);
  if (month >= `${carrierToday(now).slice(0, 7)}-01` || (expectedClosedMonth !== null && (closedCarrierRange(expectedClosedMonth).from >= month))) throw new Error('Chỉ chốt tháng đã kết thúc và sau kỳ chốt gần nhất.');
  if (!finite(expectedCodBalance) || !finite(expectedFeeBalance)) throw new Error('Tải lại số liệu trước khi chốt.');
  return { month, expectedClosedMonth, expectedCodBalance, expectedFeeBalance };
}
export function readCarrierMonthly(value: unknown): CarrierMonthly {
  if (!object(value) || typeof value.currentMonth !== 'string' || (value.closedMonth !== null && typeof value.closedMonth !== 'string') || (value.nextCloseMonth !== null && typeof value.nextCloseMonth !== 'string')
    || !['snapshotCod', 'snapshotFees', 'settledCod', 'settledFees', 'closedCod', 'closedFees', 'pendingCod', 'pendingFees', 'currentCod', 'currentFees', 'totalCod', 'totalFees', 'nextSnapshotCod', 'nextSnapshotFees', 'carryCod', 'carryFees'].every(key => finite(value[key]))
    || !Array.isArray(value.closings) || !value.closings.every(row => object(row) && typeof row.month === 'string' && finite(row.codBalance) && finite(row.feeBalance) && typeof row.closedAt === 'string' && Number.isFinite(Date.parse(row.closedAt)))) throw new Error('Chưa đọc được số liệu chốt kỳ GHN.');
  const result = value as CarrierMonthly;
  closedCarrierRange(result.currentMonth);
  if (result.closedMonth) closedCarrierRange(result.closedMonth);
  if (result.nextCloseMonth) closedCarrierRange(result.nextCloseMonth);
  if (Math.abs(result.totalCod - result.closedCod - result.pendingCod - result.currentCod) > 0.005 || Math.abs(result.totalFees - result.closedFees - result.pendingFees - result.currentFees) > 0.005) throw new Error('Số dư GHN không khớp. Vui lòng tải lại.');
  return result;
}
export function carrierRange(from: string, to: string, now = new Date()) {
  const start = day(from), end = day(to);
  if (start > end || (end - start) / 86400000 > 92 || to > carrierToday(now)) throw new Error('Chọn kỳ tối đa 93 ngày và không vượt quá hôm nay.');
  return { from, to };
}
export function carrierAmount(value: string) {
  if (!/^[1-9]\d*$/.test(value.trim()) || !Number.isSafeInteger(Number(value))) throw new Error('Nhập số tiền nguyên đồng lớn hơn 0, không dùng dấu phân cách.');
  return Number(value);
}
export function readCarrierRows(value: unknown): CarrierRows {
  if (!object(value) || !Array.isArray(value.items) || !['page', 'pageSize', 'totalItems'].every(key => Number.isSafeInteger(value[key]) && Number(value[key]) >= (key === 'totalItems' ? 0 : 1))
    || !value.items.every(row => object(row) && uuid.test(String(row.id)) && ['code', 'type', 'status', 'createdAt', 'storeName', 'reference', 'reason'].every(key => typeof row[key] === 'string')
      && Number.isFinite(Date.parse(String(row.createdAt))) && finite(row.amount) && finite(row.secondaryAmount))) throw new Error('Danh sách đối soát không hợp lệ. Vui lòng tải lại.');
  return value as CarrierRows;
}
export function readCarrierPeriod(value: unknown): CarrierPeriod {
  if (!object(value) || !['openingCod', 'collectedCod', 'receivedCod', 'legacyCodOffset', 'closingCod', 'openingFees', 'chargedFees', 'paidFees', 'legacyFeeOffset', 'closingFees'].every(key => finite(value[key]))) throw new Error('Chưa đọc được số liệu công nợ GHN.');
  return value as CarrierPeriod;
}
export function carrierProof(value: CarrierProof): CarrierProof {
  if (!value || !value.fileName.trim() || value.fileName.length > 150 || /[\x00-\x1f]/.test(value.fileName) || !['image/png', 'image/jpeg', 'image/webp'].includes(value.contentType)
    || typeof value.content !== 'string' || value.content.length > 6990508 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value.content)) throw new Error('Chọn ảnh chứng từ JPG, PNG hoặc WebP tối đa 5 MB.');
  let bytes: string;
  try { bytes = atob(value.content); } catch { throw new Error('Không đọc được ảnh chứng từ.'); }
  const valid = value.contentType === 'image/png' ? bytes.startsWith('\x89PNG\r\n\x1a\n') : value.contentType === 'image/jpeg' ? bytes.startsWith('\xff\xd8\xff') : bytes.startsWith('RIFF') && bytes.slice(8, 12) === 'WEBP';
  if (bytes.length < 12 || bytes.length > 5242880 || !valid) throw new Error('Ảnh chứng từ không đúng định dạng hoặc vượt quá 5 MB.');
  return value;
}
export function buildCarrierAttempt(id: string, draft: CarrierDraft, now = new Date()): CarrierAttempt {
  if (!uuid.test(id) || !['cod', 'fee'].includes(draft.kind)) throw new Error('Mã giao dịch không hợp lệ.');
  const range = carrierRange(draft.from, draft.to, now), amount = carrierAmount(draft.amount);
  if (closedCarrierRange(draft.from).to !== draft.to || draft.from >= `${carrierToday(now).slice(0, 7)}-01`) throw new Error('Chọn tháng GHN đã chốt, không ghi nhận thanh toán cho tháng hiện tại.');
  const at = vietnamInputToInstant(draft.at);
  if (Date.parse(at) > now.getTime() || draft.at.slice(0, 10) < '2000-01-01') throw new Error('Ngày thực nhận/trả tiền không được ở tương lai.');
  const bankReference = draft.bankReference.trim(), note = draft.note.trim();
  if (!draft.verified || !bankReference || bankReference.length > 150 || !note || note.length > 1000) throw new Error('Cần mã giao dịch, ghi chú và xác nhận đã kiểm tra giao dịch ngân hàng.');
  if (draft.at.slice(0, 10) <= draft.to) throw new Error('Ngày thực nhận/trả tiền phải từ đầu tháng tiếp theo kỳ đã chốt.');
  const common = { id, ...range, amount, bankReference };
  return { kind: draft.kind, mode: 'period', body: draft.kind === 'cod'
    ? { ...common, receivedAt: at, bankCreditVerified: true, note }
    : { ...common, paidAt: at, bankPaymentVerified: true, reason: note, evidence: carrierProof(draft.evidence!) } };
}
export function readCarrierAttempt(value: unknown): CarrierAttempt {
  if (!object(value) || !['cod', 'fee'].includes(String(value.kind)) || !object(value.body) || !uuid.test(String(value.body.id)) || !Number.isSafeInteger(value.body.amount) || Number(value.body.amount) <= 0) throw new Error('Không đọc được giao dịch đang lưu. Cần kiểm tra lịch sử trước khi tiếp tục.');
  const body = value.body;
  if (value.mode === 'period') {
    carrierRange(String(body.from), String(body.to));
    const cod = value.kind === 'cod';
    if (typeof body.bankReference !== 'string' || !body.bankReference.trim() || body.bankReference.length > 150 || body[cod ? 'bankCreditVerified' : 'bankPaymentVerified'] !== true || typeof body[cod ? 'note' : 'reason'] !== 'string' || !Number.isFinite(Date.parse(String(body[cod ? 'receivedAt' : 'paidAt'])))) throw new Error('Giao dịch đang lưu không hợp lệ.');
    if (!cod) carrierProof(body.evidence as CarrierProof);
    return value as CarrierAttempt;
  }
  if (value.mode !== undefined) throw new Error('Loại giao dịch đang lưu không hợp lệ.');
  // Previously submitted shipment-based drafts must retain their original endpoint and payload.
  if (!Array.isArray(body.allocations) || !body.allocations.length || body.allocations.length > 200 || typeof body.from !== 'string' || typeof body.to !== 'string'
    || typeof body.bankReference !== 'string' || !body.bankReference.trim()) throw new Error('Giao dịch đang lưu không đầy đủ.');
  const cod = value.kind === 'cod';
  let sum = 0;
  const ids = new Set<string>();
  for (const line of body.allocations) {
    if (!object(line) || !uuid.test(String(line[cod ? 'shipmentId' : 'chargeId'])) || !Number.isSafeInteger(line[cod ? 'codAmount' : 'amount']) || Number(line[cod ? 'codAmount' : 'amount']) <= 0) throw new Error('Phân bổ đang lưu không hợp lệ.');
    const id = String(line[cod ? 'shipmentId' : 'chargeId']);
    if (ids.has(id)) throw new Error('Phân bổ đang lưu bị trùng.');
    ids.add(id); sum += Number(line[cod ? 'codAmount' : 'amount']);
  }
  if (sum !== body.amount || body[cod ? 'bankCreditVerified' : 'bankPaymentVerified'] !== true || typeof body[cod ? 'note' : 'reason'] !== 'string' || !Number.isFinite(Date.parse(String(body[cod ? 'receivedAt' : 'paidAt'])))) throw new Error('Giao dịch đang lưu không hợp lệ.');
  if (!cod) carrierProof(body.evidence as CarrierProof);
  return value as CarrierAttempt;
}
export async function submitCarrierAttempt(attempt: CarrierAttempt, post: (path: string, body: unknown) => Promise<unknown>, storage: CarrierStorage, key: string) {
  readCarrierAttempt(attempt);
  const json = JSON.stringify(attempt), old = storage.getItem(key);
  if (old && old !== json) throw new Error('Còn giao dịch chưa xác nhận kết quả. Hãy xử lý giao dịch đó trước.');
  try { storage.setItem(key, json); } catch { throw new Error('Không lưu được bản nháp an toàn. Kiểm tra dung lượng trình duyệt hoặc chọn ảnh chứng từ nhỏ hơn rồi thử lại.'); }
  const result = await post(`/admin/marketplace-finance/${attempt.mode === 'period' ? (attempt.kind === 'cod' ? 'carrier-period-receipts' : 'carrier-period-fee-payments') : (attempt.kind === 'cod' ? 'cod-receipts' : 'carrier-fee-payments')}`, attempt.body);
  if (!object(result) || result.id !== attempt.body.id) throw new Error('Chưa xác nhận được kết quả. Thử lưu lại cùng giao dịch để đối chiếu.');
  storage.removeItem(key);
}
