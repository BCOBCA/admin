import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { decodeSupportPage, type SupportPage } from './support';

export function useSupport(query: string) {
  const [revision, setRevision] = useState(0);
  const key = `${revision}:${query}`;
  const [result, setResult] = useState<{ key: string; data: SupportPage | null; error: string }>({ key: '', data: null, error: '' });
  useEffect(() => {
    let active = true;
    api.request(`/admin/support?${query}`).then(decodeSupportPage).then(data => { if (active) setResult({ key, data, error: '' }); })
      .catch(error => { if (active) setResult({ key, data: null, error: error instanceof Error ? error.message : 'Không tải được yêu cầu hỗ trợ.' }); });
    return () => { active = false; };
  }, [query, key]);
  return { data: result.key === key ? result.data : null, error: result.key === key ? result.error : '', busy: result.key !== key, refresh: () => setRevision(value => value + 1) };
}
