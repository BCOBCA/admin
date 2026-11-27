import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ApiError } from '../services/client';
import { decodeUserOrderResource, type UserOrderResource } from './storeResources';

export function useUserOrder(userId: string, orderId: string) {
  const [revision, setRevision] = useState(0);
  const key = `${userId}/${orderId}/${revision}`;
  const [result, setResult] = useState<{ key: string; data: UserOrderResource | null; error: string; status: number }>({ key: '', data: null, error: '', status: 0 });
  useEffect(() => {
    let active = true;
    if (!userId || !orderId) return;
    void api.get(`/admin/users/${encodeURIComponent(userId)}/orders/${encodeURIComponent(orderId)}`).then(decodeUserOrderResource).then(data => {
      if (data.userId !== userId || data.id !== orderId) throw new Error('Dữ liệu không khớp người dùng hoặc đơn hàng đã chọn.');
      if (active) setResult({ key, data, error: '', status: 200 });
    }).catch(error => { if (active) setResult({ key, data: null, error: error instanceof Error ? error.message : 'Không thể tải chi tiết đơn hàng.', status: error instanceof ApiError ? error.status : 0 }); });
    return () => { active = false; };
  }, [userId, orderId, key]);
  const invalid = !userId || !orderId;
  return { data: !invalid && result.key === key ? result.data : null, loading: !invalid && result.key !== key, error: invalid ? 'Đường dẫn chi tiết không hợp lệ.' : result.key === key ? result.error : '', status: invalid ? 404 : result.key === key ? result.status : 0, retry: () => setRevision(value => value + 1) };
}
