import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ApiError } from '../services/client';
import { decodeUserDetail, initialUserPages, userDetailQuery, type UserDetail, type UserSection } from './users';

export function useUserDetail(id: string) {
  const [pages, setPages] = useState(initialUserPages);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ key: string; data: UserDetail | null; error: string; status: number }>({ key: '', data: null, error: '', status: 0 });
  const query = userDetailQuery(pages), key = `${id}?${query}#${revision}`;
  useEffect(() => {
    let active = true;
    if (!id) return;
    void api.get(`/admin/users/${encodeURIComponent(id)}?${query}`).then(decodeUserDetail).then(data => {
      if (data.user.id !== id) throw new Error('Dữ liệu không khớp người dùng đã chọn.');
      if (active) setResult({ key, data, error: '', status: 200 });
    }).catch(error => { if (active) setResult({ key, data: null, error: error instanceof Error ? error.message : 'Không thể tải chi tiết.', status: error instanceof ApiError ? error.status : 0 }); });
    return () => { active = false; };
  }, [id, query, key]);
  return { user: result.data?.user.id === id ? result.data.user : null, data: result.key === key ? result.data : null, loading: !!id && result.key !== key, error: !id ? 'Đường dẫn người dùng không hợp lệ.' : result.key === key ? result.error : '', status: !id ? 404 : result.key === key ? result.status : 0,
    refresh: () => setRevision(v => v + 1), page: (section: UserSection, value: number) => setPages(previous => ({ ...previous, [section]: value })) };
}
