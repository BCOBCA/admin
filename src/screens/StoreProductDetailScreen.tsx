import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { money, number } from '../features/dashboard';
import { orderTime } from '../features/storeOrders';
import { decodeProductResource, type ProductResource } from '../features/storeResources';
import { useStoreResource } from '../features/useStoreResource';
import { ResourceField, ResourceImage, ResourcePanel, ResourceLayout, StoreResourceLayout, resourceStyles as r } from '../components/stores/StoreResourceLayout';
import { ui } from '../components/stores/StoreControls';

const tabs = [{ key: 'info', label: 'Thông tin' }, { key: 'description', label: 'Mô tả' }, { key: 'variants', label: 'Phân loại & giá' }, { key: 'stock', label: 'Tồn kho' }] as const;
type Tab = typeof tabs[number]['key'];
function ProductContent({ detail }: { detail: ProductResource }) {
  const { width } = useWindowDimensions();
  const wide = width >= 1100;
  const [selected, setSelected] = useState(0);
  const [tab, setTab] = useState<Tab>('info');
  const { product } = detail;
  const imageSize = Math.max(160, Math.min(300, width - 96));
  const status = product.status !== 1 ? 'Tạm ẩn' : product.availableStock === 0 ? 'Hết hàng' : 'Đang bán';
  const packaging = [
    ['Khối lượng', detail.shippingWeightGrams, 'g'], ['Chiều dài', detail.shippingLengthCm, 'cm'],
    ['Chiều rộng', detail.shippingWidthCm, 'cm'], ['Chiều cao', detail.shippingHeightCm, 'cm'],
  ] as const;
  return <View style={wide ? r.row : r.column}>
    <View style={[r.column, wide && r.flex]}>
      <ResourcePanel><View style={width >= 1000 ? r.row : r.column}>
        <View style={[styles.gallery, { maxWidth: '100%', width: imageSize }]}>
          <ResourceImage key={detail.images[selected] ?? ''} uri={detail.images[selected] ?? ''} label={product.name} size={imageSize} />
          {detail.images.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnails}>{detail.images.map((uri, index) => <Pressable key={`${uri}/${index}`} accessibilityRole="button" accessibilityLabel={`Xem ảnh ${index + 1}`} aria-pressed={selected === index} onPress={() => setSelected(index)} style={[styles.thumbnail, selected === index && styles.selectedThumbnail]}><ResourceImage uri={uri} label={`Ảnh ${index + 1}`} size={48} /></Pressable>)}</ScrollView>}
          {detail.images.length === 0 && <Text style={ui.muted}>Chưa có ảnh sản phẩm.</Text>}
        </View>
        <View style={[r.column, width >= 1000 && r.flex]}>
          <Text style={styles.name}>{product.name}</Text>
          <Text selectable style={ui.muted}>SKU: {product.sku || '—'}</Text>
          <View style={r.divider}><Text style={ui.muted}>Giá bán</Text><Text style={styles.price}>{money(product.salePrice ?? product.basePrice)}</Text>{product.salePrice != null && product.salePrice < product.basePrice && <Text style={styles.oldPrice}>{money(product.basePrice)}</Text>}</View>
          <View style={r.wrap}><ResourceField label="Danh mục" value={product.categoryName} /><ResourceField label="Thương hiệu" value={product.brandName} /></View>
          <View style={styles.metrics}><ResourceField label="Phân loại" value={number(product.variantCount)} /><ResourceField label="Có thể bán" value={number(product.availableStock)} /></View>
        </View>
      </View></ResourcePanel>
      <ResourcePanel>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>{tabs.map(item => <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: tab === item.key }} onPress={() => setTab(item.key)} style={[styles.tab, tab === item.key && styles.activeTab]}><Text style={[styles.tabText, tab === item.key && styles.activeTabText]}>{item.label}</Text></Pressable>)}</ScrollView>
        {tab === 'description' && <Text selectable style={r.body}>{detail.description || 'Chưa có mô tả.'}</Text>}
        {tab === 'info' && <>
          {detail.specifications.length === 0 && <Text style={ui.muted}>Chưa có thông số sản phẩm.</Text>}
          {detail.specifications.map((group, i) => <View key={`${group.name}/${i}`} style={r.column}>{!!group.name && <Text style={r.panelTitle}>{group.name}</Text>}{group.items.map(item => <ResourceField key={item.key} label={item.label} value={`${typeof item.value === 'boolean' ? item.value ? 'Có' : 'Không' : typeof item.value === 'object' ? JSON.stringify(item.value) : String(item.value)}${item.unit ? ` ${item.unit}` : ''}`} />)}</View>)}
          <View style={r.divider}><Text style={r.panelTitle}>Thông tin đóng gói</Text><View style={r.wrap}>{packaging.map(([label, value, unit]) => <ResourceField key={label} label={label} value={value == null ? '—' : `${number(value)} ${unit}`} />)}</View></View>
        </>}
        {(tab === 'variants' || tab === 'stock') && <>
          <Text style={ui.muted}>Hiển thị {number(detail.variants.length)} / {number(product.variantCount)} phân loại</Text>
          {detail.variants.length === 0 && <Text style={ui.muted}>Chưa có phân loại.</Text>}
          {detail.variants.map(variant => <View key={variant.id} style={r.divider}>
            <View style={styles.variantHeader}><Text style={r.panelTitle}>{variant.name || 'Mặc định'}</Text><Text style={ui.muted}>{variant.active ? 'Đang sử dụng' : 'Tạm ngừng'}</Text></View>
            <Text selectable style={ui.muted}>SKU: {variant.sku || '—'}</Text>
            {tab === 'variants' ? <View style={r.wrap}><ResourceField label="Giá bán" strong value={money(variant.salePrice ?? variant.price)} /><ResourceField label="Giá gốc" value={money(variant.price)} /><ResourceField label="Có thể bán" value={number(variant.available)} /></View>
              : <View style={r.wrap}><ResourceField label="Trong kho" value={number(variant.stock)} /><ResourceField label="Đã giữ" value={number(variant.reserved)} /><ResourceField label="Có thể bán" strong value={number(variant.available)} /></View>}
          </View>)}
        </>}
      </ResourcePanel>
    </View>
    <View style={wide ? r.side : r.column}><ResourcePanel title="Trạng thái sản phẩm"><Text style={[styles.status, product.status === 1 && product.availableStock > 0 && styles.activeStatus]}>{status}</Text><ResourceField label="Ngày tạo" value={orderTime(product.createdAt)} /><ResourceField label="Cập nhật gần nhất" value={orderTime(product.updatedAt)} /><ResourceField label="Trong kho" value={number(product.stockQuantity)} /><ResourceField label="Đã giữ cho đơn" value={number(product.reservedQuantity)} /></ResourcePanel></View>
  </View>;
}
export default function StoreProductDetailScreen() {
  const params = useLocalSearchParams<{ storeId?: string; id?: string; source?: string }>();
  const router = useRouter();
  const storeId = typeof params.storeId === 'string' ? params.storeId : '';
  const id = typeof params.id === 'string' ? params.id : '';
  const state = useStoreResource(storeId, id, 'products', decodeProductResource);
  const openShop = () => { if (state.data) router.push({ pathname: '/stores', params: { storeId: state.data.store.id } }); };
  if (params.source === 'products') return <ResourceLayout title="Chi tiết sản phẩm" subtitle={state.data?.store.name} onSubtitlePress={openShop} backLabel="Quay lại danh sách sản phẩm" onBack={() => router.canGoBack() ? router.back() : router.replace('/products')} {...state}>{state.data && <ProductContent key={`${storeId}/${id}`} detail={state.data} />}</ResourceLayout>;
  return <StoreResourceLayout title="Chi tiết sản phẩm" storeId={storeId} tab="products" storeName={state.data?.store.name} onStorePress={openShop} {...state}>{state.data && <ProductContent key={`${storeId}/${id}`} detail={state.data} />}</StoreResourceLayout>;
}
const styles = StyleSheet.create({
  gallery: { gap: 10, minWidth: 0 }, thumbnails: { gap: 8 }, thumbnail: { borderWidth: 2, borderColor: 'transparent', borderRadius: 8 }, selectedThumbnail: { borderColor: '#E72B3C' },
  name: { fontSize: 19, lineHeight: 28, fontWeight: '700', color: '#352B3F' }, price: { fontSize: 25, lineHeight: 34, fontWeight: '700', color: '#D92B40' }, oldPrice: { fontSize: 12, color: '#95899F', textDecorationLine: 'line-through' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 28, backgroundColor: '#F8F7FA', borderRadius: 8, padding: 14 }, tabs: { gap: 8, borderBottomWidth: 1, borderBottomColor: '#F0ECF3' }, tab: { minHeight: 42, paddingHorizontal: 12, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' }, activeTab: { borderBottomColor: '#E72B3C' }, tabText: { fontSize: 12, color: '#85798E' }, activeTabText: { color: '#D92B40', fontWeight: '600' }, variantHeader: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }, status: { fontSize: 12, color: '#85798E', backgroundColor: '#F3F0F6', borderRadius: 8, padding: 12 }, activeStatus: { color: '#24894A', backgroundColor: '#EAF8EF' },
});
