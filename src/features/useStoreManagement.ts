import { useEffect, useState } from 'react';
import { dateRange, type DateRange, type Preset } from './dashboard';
import { api } from '../services/api';
import { initialSectionPages, storeDetailQuery, type StoreSection, decodeStoreDetail, decodeStorePage, decodeStoreSummary, initialFilters, storeQuery, type StoreDetail, type StoreFilters, type StorePage, type StoreSummary } from './stores';

type Result<T> = { key: string; data: T | null; error: string };
const empty = { key: '', data: null, error: '' };
export function useStoreManagement(deepLink?: string, autoSelect = true, pinnedStoreId?: string) {
  const [filterState, setFilterState] = useState(() => ({ source: deepLink, filters: initialFilters(deepLink) }));
  const filters = filterState.source === deepLink ? filterState.filters : initialFilters(deepLink);
  const [listResult, setListResult] = useState<Result<StorePage>>(empty);
  const [summaryResult, setSummaryResult] = useState<Result<StoreSummary>>(empty);
  const [detailResult, setDetailResult] = useState<Result<StoreDetail>>(empty);
  const [selection, updateSelection] = useState<string | null>(null);
  const selected = pinnedStoreId ?? selection;
  const [days, setDays] = useState(0);
  const [ordersPeriod, setOrdersPeriod] = useState<{ range: DateRange; preset: Preset }>(() => ({ range: dateRange('thisMonth'), preset: 'thisMonth' }));
  const [sectionPages, setSectionPages] = useState(initialSectionPages);
  const setSelected = (id: string | null) => { updateSelection(id); setSectionPages(initialSectionPages); };
  const setSectionPage = (section: StoreSection, page: number) => setSectionPages(previous => ({ ...previous, [section]: page }));
  const setOrdersRange = (range: DateRange, preset: Preset) => { setOrdersPeriod({ range, preset }); setSectionPage('orders', 1); };
  const detailQuery = storeDetailQuery(days, sectionPages, ordersPeriod.range);
  const [revision, setRevision] = useState(0);
  const query = storeQuery(filters);
  const summaryKey = String(revision);
  const listKey = `${query}#${revision}#${autoSelect}`;
  const detailKey = `${selected}#${detailQuery}#${revision}`;
  useEffect(() => {
    let active = true;
    void api.get('/admin/stores/summary').then(decodeStoreSummary).then(data => { if (active) setSummaryResult({ key: summaryKey, data, error: '' }); })
      .catch(e => { if (active) setSummaryResult({ key: summaryKey, data: null, error: e.message }); });
    return () => { active = false; };
  }, [summaryKey]);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => { void api.get(`/admin/stores?${query}`).then(decodeStorePage).then(data => {
      if (!active) return;
      setListResult({ key: listKey, data, error: '' });
      updateSelection(previous => data.items.some(s => s.id === previous) ? previous : autoSelect ? data.items[0]?.id ?? null : null);
    }).catch(e => { if (active) { setListResult({ key: listKey, data: null, error: e.message }); updateSelection(null); } }); }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [query, listKey, autoSelect]);
  useEffect(() => {
    let active = true;
    if (selected) void api.get(`/admin/stores/${selected}?${detailQuery}`).then(decodeStoreDetail).then(data => {
      if (data.store.id !== selected) throw new Error('Dữ liệu không khớp cửa hàng đã chọn.');
      if (active) setDetailResult({ key: detailKey, data, error: '' });
    }).catch(e => { if (active) setDetailResult({ key: detailKey, data: null, error: e.message }); });
    return () => { active = false; };
  }, [selected, detailQuery, detailKey]);
  const filter = (patch: Partial<StoreFilters>) => setFilterState({ source: deepLink, filters: { ...filters, ...patch, page: patch.page ?? 1 } });
  return {
    filters, filter, selected, setSelected, sectionPages, setSectionPage, days, setDays, ordersRange: ordersPeriod.range, ordersPreset: ordersPeriod.preset, setOrdersRange, refresh: () => setRevision(value => value + 1),
    page: listResult.key === listKey ? listResult.data : null, busy: listResult.key !== listKey, error: listResult.key === listKey ? listResult.error : '',
    summary: summaryResult.key === summaryKey ? summaryResult.data : null, summaryError: summaryResult.key === summaryKey ? summaryResult.error : '',
    detail: detailResult.key === detailKey ? detailResult.data : null,
    detailBusy: !!selected && detailResult.key !== detailKey, detailError: detailResult.key === detailKey ? detailResult.error : '',
  };
}
