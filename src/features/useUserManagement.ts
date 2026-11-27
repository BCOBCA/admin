import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { decodeUserPage, decodeUserSummary, initialUserFilters, userQuery, type UserFilters, type UserPage, type UserRow, type UserSummary } from './users';

type Result<T> = { key: string; data: T | null; error: string };
export function useUserManagement() {
  const [filters, setFilters] = useState(initialUserFilters);
  const [revision, setRevision] = useState(0);
  const [list, setList] = useState<Result<UserPage<UserRow>>>({ key: '', data: null, error: '' });
  const [summary, setSummary] = useState<Result<UserSummary>>({ key: '', data: null, error: '' });
  const query = userQuery(filters), listKey = `${query}#${revision}`, summaryKey = String(revision);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    let active = true;
    void api.get('/admin/users/summary').then(decodeUserSummary).then(data => { if (active) setSummary({ key: summaryKey, data, error: '' }); })
      .catch(error => { if (active) setSummary({ key: summaryKey, data: null, error: error.message }); });
    return () => { active = false; };
  }, [summaryKey]);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => { void api.get(`/admin/users?${query}`).then(decodeUserPage).then(data => { if (active) setList({ key: listKey, data, error: '' }); })
      .catch(error => { if (active) setList({ key: listKey, data: null, error: error.message }); }); }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [query, listKey]);
  return {
    filters, filter: (patch: Partial<UserFilters>) => setFilters(previous => ({ ...previous, ...patch, page: patch.page ?? 1 })), reset: () => setFilters(initialUserFilters), refresh,
    page: list.key === listKey ? list.data : null, loading: list.key !== listKey, error: list.key === listKey ? list.error : '',
    summary: summary.key === summaryKey ? summary.data : null, summaryError: summary.key === summaryKey ? summary.error : '',
  };
}
