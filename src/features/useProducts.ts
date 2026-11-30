import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { decodeProducts, type ProductPage } from './products';

export function useProducts(query: string) {
  const [result, setResult] = useState<{ key: string; data: ProductPage | null; error: string }>({ key: '', data: null, error: '' });
  const [revision, setRevision] = useState(0);
  const key = `${revision}:${query}`;
  useEffect(() => {
    let current = true;
    api.request(`/admin/products?${query}`).then(decodeProducts).then(data => {
      if (current) setResult({ key, data, error: '' });
    }).catch(error => {
      if (current) setResult({ key, data: null, error: error instanceof Error ? error.message : 'Không tải được sản phẩm.' });
    });
    return () => { current = false; };
  }, [query, key]);
  return { data: result.key === key ? result.data : null, error: result.key === key ? result.error : '', busy: result.key !== key, refresh: () => setRevision(value => value + 1) };
}
