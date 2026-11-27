import { useLocalSearchParams } from 'expo-router';
import { decodeOrderResource } from '../features/storeResources';
import { useStoreResource } from '../features/useStoreResource';
import { StoreResourceLayout } from '../components/stores/StoreResourceLayout';
import { OrderDetailContent } from '../components/orders/OrderDetailContent';

export default function StoreOrderDetailScreen() {
  const params = useLocalSearchParams<{ storeId?: string; id?: string }>();
  const storeId = typeof params.storeId === 'string' ? params.storeId : '';
  const id = typeof params.id === 'string' ? params.id : '';
  const state = useStoreResource(storeId, id, 'orders', decodeOrderResource);
  return <StoreResourceLayout title="Chi tiết đơn hàng" storeId={storeId} tab="orders" storeName={state.data?.store.name} {...state}>{state.data && <OrderDetailContent order={state.data} />}</StoreResourceLayout>;
}
