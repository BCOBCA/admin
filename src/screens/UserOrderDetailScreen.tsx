import { useLocalSearchParams, useRouter } from 'expo-router';
import { OrderDetailContent } from '../components/orders/OrderDetailContent';
import { ResourceLayout } from '../components/stores/StoreResourceLayout';
import { useUserOrder } from '../features/useUserOrder';

export default function UserOrderDetailScreen() {
  const params = useLocalSearchParams<{ id?: string; orderId?: string }>();
  const userId = typeof params.id === 'string' ? params.id : '';
  const orderId = typeof params.orderId === 'string' ? params.orderId : '';
  const state = useUserOrder(userId, orderId);
  const router = useRouter();
  const back = () => router.canGoBack() ? router.back() : router.replace({ pathname: '/users/[id]', params: { id: userId, tab: 'orders' } });
  return <ResourceLayout title="Chi tiết đơn hàng" subtitle={state.data?.userName} backLabel="Quay lại người dùng" onBack={back} {...state}>{state.data && <OrderDetailContent scope="user" order={state.data} />}</ResourceLayout>;
}
