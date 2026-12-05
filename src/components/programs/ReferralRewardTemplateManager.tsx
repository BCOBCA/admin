import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { StoreDialog, StoreSelect } from '../stores/StoreControls';
import { ProgramButton, ProgramField, ProgramPager, ProgramState, p, useProgramResource } from './ProgramUi';
import type { RewardVoucherOption } from './ReferralRankBundleEditor';
import { programMoney, readProgramPage } from '../../features/referral-program';
import { rewardTemplateRequest, type RewardTemplateFormState } from '../../features/referral-reward-templates';
import { api } from '../../services/api';
import { readVoucherOption, readVoucherSearch, voucherSearchPath } from '../../features/referral-voucher-search';

const readTargets = (value: unknown) => readProgramPage<{ id: string; name: string }>(value);
export function ReferralRewardTemplateManager({ onClose,onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [editing,setEditing] = useState<RewardVoucherOption | null | undefined>(),[search,setSearch] = useState(''),[page,setPage] = useState(1);
  const [submitted,setSubmitted] = useState(''),[privateOnly,setPrivateOnly] = useState(true),[attempt,setAttempt] = useState(0);
  const data = useProgramResource(editing === undefined ? voucherSearchPath(submitted,page,privateOnly) : null,readVoucherSearch,attempt);
  if (editing !== undefined) return <RewardTemplateEditor initial={editing} onClose={() => setEditing(undefined)} onSaved={onSaved} />;
  return <StoreDialog visible title="Mẫu voucher thưởng giới thiệu" maxWidth={760} onClose={onClose}><View style={{ gap: 16 }}>
    <Text style={p.muted}>Mẫu thưởng riêng không công khai để thu thập. Sửa mẫu chỉ dùng cho cấu hình mới; không thay đổi snapshot phần thưởng đã công bố hoặc voucher đã cấp.</Text>
    <View style={[p.row,{ alignItems: 'flex-end' }]}><ProgramField label="Tìm theo tên hoặc mã voucher" value={search} onChange={setSearch} /><ProgramButton secondary title="Tìm" onPress={() => { setSubmitted(search); setPage(1); setAttempt(value => value+1); }} /><ProgramButton title="Tạo mẫu riêng" onPress={() => setEditing(null)} /></View>
    <StoreSelect label="Nguồn voucher" value={privateOnly ? 'private' : 'all'} options={[{ key: 'private',label: 'Mẫu thưởng riêng' },{ key: 'all',label: 'Thêm voucher sàn' }]} onChange={value => { setPrivateOnly(value === 'private'); setPage(1); }} />
    <ProgramState loading={data.loading} error={data.error} retry={() => setAttempt(value => value+1)} />
    {data.data?.items.map(template => <View key={template.id} style={p.line}><View style={[p.row,{ justifyContent: 'space-between' }]}><View style={{ flex: 1,minWidth: 180,gap: 4 }}><Text style={p.label}>{template.name}</Text><Text style={p.muted}>{template.code} · {programMoney(template.value)} · Đơn từ {programMoney(template.minOrderAmount)}</Text></View>{template.isPrivate && <ProgramButton secondary title="Chỉnh mẫu" onPress={() => setEditing(template)} />}</View></View>)}
    {data.data?.totalItems === 0 && <Text style={p.muted}>Không tìm thấy mẫu phù hợp.</Text>}{data.data && <><Text style={p.muted}>{data.data.totalItems} kết quả · Trang {page}/{Math.max(1,data.data.totalPages)}</Text><ProgramPager page={page} totalPages={data.data.totalPages} onChange={setPage} /></>}
  </View></StoreDialog>;
}
export function RewardTemplateEditor({ initial,onClose,onSaved }: { initial: RewardVoucherOption | null; onClose: () => void; onSaved: (template: RewardVoucherOption) => void }) {
  const [form,setForm] = useState<RewardTemplateFormState>(() => {
    const targets = initial?.targets ?? [];
    return { code: initial?.code ?? `REF-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`.toUpperCase(),name: initial?.name ?? '',discountType: initial?.discountType ?? 'FIXED',discountValue: initial?.discountValue === undefined ? '' : String(initial.discountValue),maxDiscount: initial?.maxDiscount == null ? '' : String(initial.maxDiscount),minOrderAmount: String(initial?.minOrderAmount ?? 0),minLevel: String(initial?.minLevel ?? 1),scope: !targets.length ? 'ALL' : targets.every(t => t.productId) ? 'PRODUCT' : targets.every(t => t.categoryId) ? 'CATEGORY' : 'MIXED',targets,updatedAt: initial?.updatedAt ?? null };
  });
  const [search,setSearch] = useState(''),[page,setPage] = useState(1),[attempt,setAttempt] = useState(0),[error,setError] = useState(''),[busy,setBusy] = useState(false);
  const targets = useProgramResource(['PRODUCT','CATEGORY'].includes(form.scope) ? `/admin/affiliate/targets?scope=${form.scope}&search=${encodeURIComponent(search)}&page=${page}&pageSize=20` : null,readTargets,attempt);
  const field = (key: keyof RewardTemplateFormState) => (value: string) => setForm(old => ({ ...old,[key]: value }));
  const save = async () => {
    setBusy(true); setError('');
    try { const result = await api.request(initial ? `/admin/referral-reward-templates/${initial.id}` : '/admin/referral-reward-templates',initial ? 'PUT' : 'POST',rewardTemplateRequest(form,!!initial)); onSaved(readVoucherOption(result)); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Không lưu được mẫu voucher.'); }
    finally { setBusy(false); }
  };
  return <StoreDialog visible title={initial ? 'Chỉnh mẫu voucher thưởng riêng' : 'Tạo mẫu voucher thưởng riêng'} maxWidth={780} onClose={() => { if (!busy) onClose(); }}><View style={{ gap: 16 }}>
      <View style={p.row}><ProgramField label="Mã mẫu" value={form.code} onChange={field('code')} /><ProgramField label="Tên mẫu voucher" value={form.name} onChange={field('name')} /></View>
      <StoreSelect label="Loại giảm giá" value={form.discountType} options={[{ key: 'FIXED',label: 'Mệnh giá cố định' },{ key: 'PERCENT',label: 'Giảm theo phần trăm' },{ key: 'SHIPPING',label: 'Giảm phí vận chuyển' }]} onChange={field('discountType')} />
      <View style={p.row}><ProgramField numeric label={form.discountType === 'PERCENT' ? 'Tỷ lệ giảm (%)' : 'Mệnh giá voucher (đ)'} value={form.discountValue} onChange={field('discountValue')} />{form.discountType === 'PERCENT' && <ProgramField numeric label="Mức giảm tối đa (đ)" value={form.maxDiscount} onChange={field('maxDiscount')} />}<ProgramField numeric label="Giá trị đơn tối thiểu (đ)" value={form.minOrderAmount} onChange={field('minOrderAmount')} /><ProgramField numeric label="Cấp thành viên tối thiểu" value={form.minLevel} onChange={field('minLevel')} /></View>
      <Text style={p.muted}>Thời hạn sử dụng và số lượng từng loại được cấu hình trong nhóm Top hoặc bộ voucher hạng năm.</Text>
      <StoreSelect label="Phạm vi áp dụng" value={form.scope} options={[{ key: 'ALL',label: 'Tất cả hàng hóa hợp lệ' },{ key: 'PRODUCT',label: 'Theo sản phẩm' },{ key: 'CATEGORY',label: 'Theo danh mục' },...(form.scope === 'MIXED' ? [{ key: 'MIXED',label: 'Phạm vi kết hợp đã cấu hình' }] : [])]} onChange={scope => { setForm(old => ({ ...old,scope,targets: [] })); setSearch(''); setPage(1); }} />
      {form.scope === 'MIXED' && <Text style={p.muted}>Giữ {form.targets.length} điều kiện phạm vi hiện có. Chọn loại phạm vi khác nếu cần thay thế toàn bộ điều kiện.</Text>}
      {['PRODUCT','CATEGORY'].includes(form.scope) && <View style={{ gap: 12 }}><ProgramField label="Tìm đối tượng áp dụng" value={search} onChange={value => { setSearch(value); setPage(1); }} /><Text style={p.muted}>Đã chọn {form.targets.length}/100 đối tượng</Text><ProgramState loading={targets.loading} error={targets.error} retry={() => setAttempt(v => v+1)} />{targets.data?.items.map(target => {
        const selected = form.targets.some(t => form.scope === 'PRODUCT' ? t.productId === target.id : t.categoryId === target.id);
        return <Pressable key={target.id} accessibilityRole="checkbox" accessibilityLabel={target.name} accessibilityState={{ checked: selected }} onPress={() => setForm(old => ({ ...old,targets: selected ? old.targets.filter(t => old.scope === 'PRODUCT' ? t.productId !== target.id : t.categoryId !== target.id) : old.targets.length >= 100 ? old.targets : [...old.targets,old.scope === 'PRODUCT' ? { productId: target.id } : { categoryId: target.id }] }))} style={[p.row,{ minHeight: 44 }]}><View style={{ width: 22,height: 22,borderWidth: 1,borderColor: '#DDD',alignItems: 'center',justifyContent: 'center' }}>{selected && <Check size={16} color="#C62D36" />}</View><Text style={[p.label,{ flex: 1 }]}>{target.name}</Text></Pressable>;
      })}<ProgramPager page={page} totalPages={targets.data?.totalPages ?? 0} onChange={setPage} /></View>}
      {!!error && <Text role="alert" style={p.error}>{error}</Text>}<ProgramButton title={busy ? 'Đang lưu…' : 'Lưu mẫu voucher'} disabled={busy} onPress={() => void save()} />
  </View></StoreDialog>;
}
