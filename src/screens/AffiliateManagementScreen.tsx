import { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import { Search } from 'lucide-react-native';
import { StoreDialog, StoreSelect } from '../components/stores/StoreControls';
import { SponsorshipForm } from '../components/programs/SponsorshipForm';
import { SponsorshipHistoryDialog } from '../components/programs/SponsorshipHistoryDialog';
import { ProgramButton, ProgramField, ProgramPage, ProgramPager, ProgramPanel, ProgramState, p, useProgramResource } from '../components/programs/ProgramUi';
import { affiliatePercent, readAffiliatePage, type AffiliateTarget, type ManagedProduct } from '../features/affiliate-management';
import { programMoney } from '../features/referral-program';
import { api, apiBaseUrl } from '../services/api';
import { colors } from '../theme';

const readProducts = (value: unknown) => readAffiliatePage<ManagedProduct>(value);
const readTargets = (value: unknown) => readAffiliatePage<AffiliateTarget>(value);
export default function AffiliateManagementScreen() {
  const [search,setSearch] = useState(''),[storeId,setStoreId] = useState(''),[categoryId,setCategoryId] = useState(''),[page,setPage] = useState(1),[revision,setRevision] = useState(0);
  const [searchFocused,setSearchFocused] = useState(false);
  const [selected,setSelected] = useState<ManagedProduct | null>(null),[reason,setReason] = useState(''),[error,setError] = useState(''),[notice,setNotice] = useState(''),[busy,setBusy] = useState(false),[creating,setCreating] = useState(false),[historyOpen,setHistoryOpen] = useState(false);
  const query = new URLSearchParams({ status: 'ACTIVE',search,page: String(page),pageSize: '20',...(storeId ? { storeId } : {}),...(categoryId ? { categoryId } : {}) }).toString();
  const products = useProgramResource(`/admin/affiliate/products?${query}`,readProducts,revision);
  const stores = useProgramResource('/admin/affiliate/targets?scope=STORE&page=1&pageSize=100',readTargets);
  const categories = useProgramResource('/admin/affiliate/targets?scope=CATEGORY&page=1&pageSize=100',readTargets);
  const refresh = () => setRevision(v => v+1);
  const suspend = async () => {
    if (!selected || !reason.trim()) { setError('Nhập lý do đình chỉ Affiliate.'); return; }
    setBusy(true); setError('');
    try {
      await api.request(`/admin/affiliate/products/${selected.id}/suspension`,'PUT',{ suspended: true,reason: reason.trim(),expectedRevision: selected.revision });
      setSelected(null); setNotice('Đã đình chỉ Affiliate của sản phẩm.'); setPage(1); refresh();
    }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Không cập nhật được trạng thái.'); }
    finally { setBusy(false); }
  };
  return <ProgramPage title="Affiliate sản phẩm" subtitle="Quản lý sản phẩm shop đang bật Affiliate và tạo chương trình tài trợ hoa hồng." action={<View style={p.row}><ProgramButton secondary title="Lịch sử tài trợ Affiliate" onPress={() => setHistoryOpen(true)} /><ProgramButton title="Tạo chương trình tài trợ" onPress={() => setCreating(true)} /></View>}>
    <View style={[p.row,{ alignItems: 'flex-end' }]}>
      <View style={{ flexGrow: 1,flexBasis: 280,minWidth: 0,gap: 6 }}>
        <Text style={{ fontSize: 11,lineHeight: 16,fontWeight: '600',color: colors.muted }}>Tìm sản phẩm</Text>
        <View style={{ flexDirection: 'row',alignItems: 'center',gap: 9,minHeight: 42,paddingHorizontal: 12,backgroundColor: colors.surface,borderWidth: 1,borderColor: searchFocused ? colors.primary : colors.border,borderRadius: 9,boxShadow: searchFocused ? '0 0 0 3px rgba(223, 64, 59, .08)' : '0 1px 2px #10182804' }}>
          <Search size={17} color={searchFocused ? colors.primary : colors.muted} aria-hidden />
          <TextInput accessibilityLabel="Tìm tên hoặc mã sản phẩm" placeholder="Nhập tên hoặc mã sản phẩm..." placeholderTextColor={colors.muted} value={search} onChangeText={value => { setSearch(value); setPage(1); }} onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)} style={{ flex: 1,minWidth: 0,minHeight: 40,paddingVertical: 9,fontSize: 13,lineHeight: 20,color: colors.text }} />
        </View>
      </View>
      <StoreSelect label="Shop" value={storeId} options={[{ key: '',label: 'Tất cả shop' },...(stores.data?.items ?? []).map(t => ({ key: t.id,label: t.name }))]} onChange={value => { setStoreId(value); setPage(1); }} />
      <StoreSelect label="Danh mục" value={categoryId} options={[{ key: '',label: 'Tất cả danh mục' },...(categories.data?.items ?? []).map(t => ({ key: t.id,label: t.name }))]} onChange={value => { setCategoryId(value); setPage(1); }} />
      <ProgramButton secondary title="Làm mới" onPress={refresh} />
    </View>
    {(stores.error || categories.error) && <Text role="alert" style={p.error}>{stores.error || categories.error}</Text>}
    {!!notice && <Text accessibilityLiveRegion="polite" style={p.notice}>{notice}</Text>}
    <ProgramPanel compact title="Sản phẩm Affiliate đang hoạt động">
      <ProgramState loading={products.loading} error={products.error} empty={!products.loading && !products.error && !products.data?.items.length ? 'Chưa có sản phẩm Affiliate đang hoạt động phù hợp với bộ lọc.' : undefined} retry={refresh} />
      {products.data?.items.map(product => <View key={product.id} style={[p.line,p.row,{ paddingVertical: 6,gap: 8 }]}>
        {!!product.imageUrl && <Image accessibilityLabel={product.name} source={{ uri: product.imageUrl.startsWith('/') ? `${apiBaseUrl.replace(/\/api\/?$/,'')}${product.imageUrl}` : product.imageUrl }} style={{ width: 40,height: 40,borderRadius: 5 }} />}
        <View style={{ flex: 1,minWidth: 180,gap: 2 }}><Text numberOfLines={2} style={[p.label,{ fontSize: 11,lineHeight: 16 }]}>{product.name}</Text><Text style={[p.muted,{ fontSize: 10,lineHeight: 15 }]}>{product.storeName} · {product.categoryName} · {programMoney(product.price)}</Text></View>
        <View style={{ gap: 2,minWidth: 90 }}><Text style={[p.muted,{ fontSize: 10,lineHeight: 14 }]}>Hoa hồng CTV</Text><Text style={[p.label,{ lineHeight: 16 }]}>{affiliatePercent(product.commissionRate)}</Text></View>
        <Pressable accessibilityRole="button" onPress={() => { setSelected(product); setReason(''); setError(''); }} style={({ pressed }) => [p.button,p.secondary,{ minHeight: 30,paddingHorizontal: 10,paddingVertical: 5,opacity: pressed ? .7 : 1 }]}><Text style={{ color: colors.primary,fontSize: 11,fontWeight: '600' }}>Đình chỉ Affiliate</Text></Pressable>
      </View>)}
      <ProgramPager page={page} totalPages={products.data?.totalPages ?? 0} onChange={setPage} />
    </ProgramPanel>
    <StoreDialog visible={!!selected} title="Đình chỉ Affiliate sản phẩm" onClose={() => { if (!busy) setSelected(null); }}><View style={{ gap: 16 }}><Text style={p.label}>{selected?.name}</Text><ProgramField label="Lý do xử lý" multiline value={reason} onChange={setReason} /><Text style={p.muted}>Ngừng quảng bá cho đơn hàng mới. Hoa hồng đã ghi nhận được xử lý theo chính sách tại thời điểm phát sinh.</Text>{!!error && <Text role="alert" style={p.error}>{error}</Text>}<ProgramButton title={busy ? 'Đang lưu…' : 'Xác nhận'} disabled={busy || !reason.trim()} onPress={() => void suspend()} /></View></StoreDialog>
    {creating && <SponsorshipForm initial={null} onClose={() => setCreating(false)} onSaved={() => { setCreating(false); setNotice('Đã tạo chương trình tài trợ Affiliate.'); refresh(); }} />}
    {historyOpen && <SponsorshipHistoryDialog onClose={() => setHistoryOpen(false)} />}
  </ProgramPage>;
}
