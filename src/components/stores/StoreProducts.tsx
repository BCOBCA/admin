import { useState } from 'react';
import { Package } from 'lucide-react-native';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { formatDate, money, number } from '../../features/dashboard';
import type { StoreDetail, StorePreview, StoreProduct } from '../../features/stores';
import { ui } from './StoreControls';

function ProductImage({ url, name }: { url: string; name: string }) {
  const [failed, setFailed] = useState(false);
  return <View style={styles.imageFrame}>{/^https?:\/\//.test(url) && !failed
    ? <Image accessibilityLabel={`Ảnh ${name}`} source={{ uri: url }} resizeMode="contain" onError={() => setFailed(true)} style={styles.image} />
    : <View accessible accessibilityLabel="Chưa có ảnh sản phẩm" style={styles.noImage}><Package size={26} color="#A195AC" /><Text style={styles.noImageText}>Chưa có ảnh</Text></View>}</View>;
}

function ProductCard({ preview, product, onOpen }: { preview: StorePreview; product?: StoreProduct; onOpen: (id: string) => void }) {
  const { width } = useWindowDimensions();
  const status = product ? product.isDeleted ? 'Đã xóa' : product.status === 1 ? 'Đang bán' : 'Đã ẩn' : preview.subtitle;
  const selling = product ? !product.isDeleted && product.status === 1 : status === 'Đang bán';
  const price = product ? product.salePrice ?? product.basePrice : preview.value;
  const facts = [
    ['Danh mục', product?.categoryName || '—'], ['Thương hiệu', product?.brandName || '—'],
    ['Tồn kho', product ? number(product.stockQuantity) : '—'], ['Đang giữ cho đơn', product ? number(product.reservedQuantity) : '—'],
    ['Có thể bán', product ? number(product.availableStock) : '—'], ['Phân loại', product ? number(product.variantCount) : '—'],
  ];
  return <View style={styles.card}>
    <View style={styles.header}>
      <ProductImage key={product?.imageUrl ?? ''} url={product?.imageUrl ?? ''} name={preview.title} />
      <View style={styles.heading}>
        <Text numberOfLines={2} style={styles.name}>{product?.name ?? preview.title}</Text>
        <Text selectable numberOfLines={1} style={ui.muted}>SKU: {product?.sku || '—'}</Text>
        <View style={styles.priceRow}><Text style={styles.price}>{price == null ? '—' : money(price)}</Text>{product?.salePrice != null && product.salePrice < product.basePrice && <Text style={styles.originalPrice}>{money(product.basePrice)}</Text>}<View style={[styles.badge, selling ? styles.selling : styles.hidden]}><Text style={[styles.badgeText, selling ? styles.sellingText : styles.hiddenText]}>{status || '—'}</Text></View></View>
      </View>
    </View>
    <View style={styles.facts}>{facts.map(([label, value]) => <View key={label} style={[styles.fact, width >= 1000 && styles.desktopFact, width < 600 && styles.mobileFact]}><Text style={ui.muted}>{label}</Text><Text selectable numberOfLines={1} style={styles.value}>{value}</Text></View>)}</View>
    <View style={styles.dates}><Text style={ui.muted}>Ngày tạo: {preview.createdAt ? formatDate(preview.createdAt) : '—'}</Text><Text style={ui.muted}>Cập nhật: {product ? formatDate(product.updatedAt) : '—'}</Text><Pressable accessibilityRole="link" accessibilityLabel={`Xem chi tiết sản phẩm ${preview.title}`} onPress={() => onOpen(preview.id)} style={styles.detailsLink}><Text style={styles.detailsText}>Xem chi tiết</Text></Pressable></View>
  </View>;
}

export function StoreProducts({ detail, onOpen }: { onOpen: (id: string) => void; detail: Pick<StoreDetail, 'products' | 'productDetails'> }) {
  return <View style={styles.section}>
    <View style={styles.sectionHeader}><Text role="heading" aria-level={2} style={styles.title}>Sản phẩm</Text><Text style={ui.muted}>Chỉ xem</Text></View>
    {detail.products.length === 0 ? <View style={ui.empty}><Package size={28} color="#A195AC" /><Text style={ui.bodyText}>Cửa hàng chưa có sản phẩm.</Text></View>
      : detail.products.map((preview, index) => <ProductCard key={preview.id} preview={preview} product={detail.productDetails?.[index]} onOpen={onOpen} />)}
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 12 }, sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { fontSize: 15, fontWeight: '700', color: '#352B3F', borderLeftWidth: 3, borderLeftColor: '#F0283B', paddingLeft: 8 },
  card: { borderWidth: 1, borderColor: '#EDE9F0', borderRadius: 8, padding: 12, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 }, heading: { flex: 1, minWidth: 0, gap: 4 },
  imageFrame: { width: 72, height: 72, backgroundColor: '#F8F7FA', borderWidth: 1, borderColor: '#F0ECF3', borderRadius: 6, overflow: 'hidden' },
  image: { width: '100%', height: '100%' }, noImage: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 }, noImageText: { fontSize: 9, color: '#8B8494' },
  name: { fontSize: 13, lineHeight: 19, fontWeight: '600', color: '#352B3F' },
  priceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }, price: { fontSize: 14, fontWeight: '600', color: '#DB2C43' }, originalPrice: { fontSize: 11, color: '#8B8494', textDecorationLine: 'line-through' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 }, badgeText: { fontSize: 10 },
  selling: { backgroundColor: '#EAF8EF' }, sellingText: { color: '#24894A' }, hidden: { backgroundColor: '#F2F0F5' }, hiddenText: { color: '#756B80' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F0ECF3' }, fact: { width: '30%', minWidth: 0, gap: 2 }, desktopFact: { width: '15%' }, mobileFact: { width: '46%' },
  value: { fontSize: 12, lineHeight: 18, color: '#494052' },
  detailsLink: { marginLeft: 'auto', minHeight: 32, justifyContent: 'center' }, detailsText: { fontSize: 11, color: '#D92B40', fontWeight: '600' },
  dates: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
});
