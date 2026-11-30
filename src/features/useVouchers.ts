import { useEffect, useState } from 'react';
import { api } from '../services/api';

export function useVoucherRequest<T>(path: string, decode: (value: unknown) => T, revision = 0) {
  const key = `${path}:${revision}`;
  const [result, setResult] = useState<{ key: string; data: T | null; error: string }>({ key: '', data: null, error: '' });
  useEffect(() => {
    let active = true;
    api.request(path).then(decode).then(data => { if (active) setResult({ key, data, error: '' }); })
      .catch(error => { if (active) setResult({ key, data: null, error: error instanceof Error ? error.message : 'Không tải được dữ liệu voucher.' }); });
    return () => { active = false; };
  }, [path, decode, key]);
  return { data: result.key === key ? result.data : null, error: result.key === key ? result.error : '', busy: result.key !== key };
}
