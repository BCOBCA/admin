import { useRef, useState } from 'react';
import { api, apiBaseUrl } from '../services/api';
import { ApiError } from '../services/client';
import { readCarrierAttempt, submitCarrierAttempt, type CarrierAttempt } from './carrier-reconciliation';

export function useCarrierRecording(onRecorded: (attempt: CarrierAttempt) => void) {
  const userId = api.getSnapshot().user?.id;
  const key = `bca-carrier-recording/v1/${apiBaseUrl}/${userId}`;
  const [initial] = useState(() => {
    try {
      const raw = typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem(key);
      return { attempt: raw ? readCarrierAttempt(JSON.parse(raw)) : null, error: '' };
    } catch { return { attempt: null, error: 'Không đọc được giao dịch đang lưu. Kiểm tra lịch sử và dữ liệu trình duyệt trước khi ghi nhận thêm.' }; }
  });
  const [attempt, setAttempt] = useState<CarrierAttempt | null>(initial.attempt);
  const [error, setError] = useState(initial.error);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  async function submit(candidate: CarrierAttempt) {
    if (sending.current || initial.error) return;
    sending.current = true; setBusy(true); setError('');
    try {
      if (!userId || api.getSnapshot().user?.id !== userId) throw new Error('Phiên quản trị đã thay đổi. Vui lòng tải lại trang.');
      if (typeof sessionStorage === 'undefined') throw new Error('Ghi nhận trên trình duyệt có hỗ trợ lưu bản nháp để tránh giao dịch trùng.');
      setAttempt(candidate);
      await submitCarrierAttempt(candidate, (path, body) => api.request(path, 'POST', body), sessionStorage, key);
      setAttempt(null); onRecorded(candidate);
    } catch (e) {
      // A business rejection rolls back on the server. Network/5xx failures remain ambiguous.
      try {
        if (e instanceof ApiError && [400, 409, 422].includes(e.status)) { sessionStorage.removeItem(key); setAttempt(null); }
        else if (typeof sessionStorage !== 'undefined' && !sessionStorage.getItem(key)) setAttempt(null);
      } catch { /* Keep the draft locked if its persistence cannot be verified. */ }
      setError(e instanceof Error ? e.message : 'Chưa xác nhận được kết quả. Thử lưu lại cùng giao dịch.');
    } finally { sending.current = false; setBusy(false); }
  }
  return { attempt, error, busy, blocked: !!initial.error, submit, clearError: () => setError('') };
}
