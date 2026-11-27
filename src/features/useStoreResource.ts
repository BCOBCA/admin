import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ApiError } from '../services/client';

export function useStoreResource<T extends { id: string; store: { id: string } }>(storeId: string, id: string, kind: 'products' | 'orders', decode: (value: unknown) => T) {
  const [revision, setRevision] = useState(0);
  const key = `${storeId}/${kind}/${id}/${revision}`;
  const [result, setResult] = useState<{ key: string; data: T | null; error: string; status: number }>({ key: '', data: null, error: '', status: 0 });
  useEffect(() => {
    let active = true;
    if (!storeId || !id) return;
    void api.get(`/admin/stores/${encodeURIComponent(storeId)}/${kind}/${encodeURIComponent(id)}`).then(decode).then(data => {
      if (data.store.id !== storeId || data.id !== id) throw new Error('Dữ liệu không khớp cửa hàng hoặc mục đã chọn.');
      if (active) setResult({ key, data, error: '', status: 200 });
    }).catch(error => { if (active) setResult({ key, data: null, error: error instanceof Error ? error.message : 'Không thể tải chi tiết.', status: error instanceof ApiError ? error.status : 0 }); });
    return () => { active = false; };
  }, [storeId, id, kind, decode, key]);
  const invalid = !storeId || !id;
  return { data: !invalid && result.key === key ? result.data : null, error: invalid ? 'Đường dẫn chi tiết không hợp lệ.' : result.key === key ? result.error : '', status: invalid ? 404 : result.key === key ? result.status : 0, loading: !invalid && result.key !== key, retry: () => setRevision(value => value + 1) };
}
