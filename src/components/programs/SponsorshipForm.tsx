import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Check, CircleCheck, Info } from 'lucide-react-native';
import { StoreSelect } from '../stores/StoreControls';
import { ProgramButton, ProgramPager, ProgramState, p, useProgramResource } from './ProgramUi';
import { SponsorshipDialog } from './SponsorshipDialog';
import { SponsorshipDateTimeField } from './SponsorshipDateTimeField';
import { readAffiliatePage, sponsorshipRequest, vietnamDateInput, type AffiliateTarget, type Sponsorship, type SponsorshipForm as FormData } from '../../features/affiliate-management';
import { programMoney } from '../../features/referral-program';
import { api } from '../../services/api';
import { colors } from '../../theme';

const readTargets = (value: unknown) => readAffiliatePage<AffiliateTarget>(value);
const scopeLabels: Record<string, string> = { ALL: 'Tất cả sản phẩm hợp lệ', CATEGORY: 'Theo danh mục', STORE: 'Theo cửa hàng', PRODUCT: 'Theo sản phẩm' };
function SponsorshipField({ label, value, onChange, numeric = false, multiline = false, hint, placeholder }: { label: string; value: string; onChange: (value: string) => void; numeric?: boolean; multiline?: boolean; hint?: string; placeholder?: string }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.muted} keyboardType={numeric ? 'decimal-pad' : 'default'} multiline={multiline} style={[s.input, multiline && s.multiline]} />{!!hint && <Text style={s.hint}>{hint}</Text>}</View>;
}
export function SponsorshipForm({ initial, onClose, onSaved }: { initial: Sponsorship | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<FormData>(() => initial ? { name: initial.name, description: initial.description, status: ['SCHEDULED', 'EXHAUSTED', 'ENDED'].includes(initial.status) ? 'ACTIVE' : initial.status, scope: initial.scope, rate: String(initial.rate * 100), budget: String(initial.budget), perOrderCap: initial.perOrderCap === null ? '' : String(initial.perOrderCap), priority: String(initial.priority), startsAt: vietnamDateInput(initial.startsAt), endsAt: vietnamDateInput(initial.endsAt), targetIds: [...initial.targetIds], expectedRevision: initial.revision } : { name: '', description: '', status: 'DRAFT', scope: 'ALL', rate: '', budget: '', perOrderCap: '', priority: '0', startsAt: vietnamDateInput(new Date().toISOString()), endsAt: '', targetIds: [], expectedRevision: 0 });
  const [search, setSearch] = useState(''), [page, setPage] = useState(1), [error, setError] = useState(''), [busy, setBusy] = useState(false), [confirm, setConfirm] = useState(false), [revision, setRevision] = useState(0);
  const saving = useRef(false);
  const targets = useProgramResource(form.scope === 'ALL' ? null : `/admin/affiliate/targets?scope=${form.scope}&search=${encodeURIComponent(search)}&page=${page}&pageSize=20`, readTargets, revision);
  const field = (key: keyof FormData) => (value: string) => setForm(old => ({ ...old, [key]: value }));
  const prepare = () => { try { sponsorshipRequest(form); setError(''); setConfirm(true); } catch (failure) { setError(failure instanceof Error ? failure.message : 'Kiểm tra lại cấu hình.'); } };
  const save = async () => {
    if (saving.current) return;
    saving.current = true; setBusy(true); setError('');
    try { await api.request(initial ? `/admin/affiliate/sponsorships/${initial.id}` : '/admin/affiliate/sponsorships', initial ? 'PUT' : 'POST', sponsorshipRequest(form)); onSaved(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Không lưu được chương trình tài trợ.'); setConfirm(false); }
    finally { saving.current = false; setBusy(false); }
  };
  return <SponsorshipDialog title={initial ? 'Cấu hình chương trình tài trợ' : 'Tạo chương trình tài trợ Affiliate'} subtitle="Thiết lập mức hoa hồng bổ sung do sàn tài trợ." busy={busy} onClose={onClose} contentKey={confirm ? 'confirmation' : 'form'} footer={<>
    {!!error && <View style={{ width: '100%' }}><Text role="alert" style={p.error}>{error}</Text></View>}
    <ProgramButton secondary title={confirm ? 'Quay lại cấu hình' : 'Hủy'} disabled={busy} onPress={() => confirm ? setConfirm(false) : onClose()} />
    <ProgramButton title={busy ? 'Đang lưu…' : confirm ? 'Xác nhận lưu chương trình' : 'Kiểm tra chương trình'} disabled={busy} onPress={() => confirm ? void save() : prepare()} />
  </>}>
    {confirm ? <View style={s.section}>
      <View style={s.row}><CircleCheck size={22} color="#27844A" /><Text style={s.sectionTitle}>Kiểm tra trước khi lưu</Text></View>
      <Text style={s.programName}>{form.name}</Text>
      <View style={s.summaryRow}><Text style={s.hint}>Sàn tài trợ</Text><Text style={s.summaryValue}>{form.rate}%</Text></View>
      <View style={s.summaryRow}><Text style={s.hint}>Tổng ngân sách</Text><Text style={s.summaryValue}>{programMoney(Number(form.budget))}</Text></View>
      <View style={s.summaryRow}><Text style={s.hint}>Phạm vi áp dụng</Text><Text style={s.summaryValue}>{scopeLabels[form.scope]}{form.scope === 'ALL' ? '' : ` · ${form.targetIds.length} đối tượng`}</Text></View>
      <View style={s.summaryRow}><Text style={s.hint}>Thời gian (giờ Việt Nam)</Text><Text style={s.summaryValue}>{form.startsAt} → {form.endsAt}</Text></View>
      <View style={s.summaryRow}><Text style={s.hint}>Trạng thái</Text><Text style={s.summaryValue}>{form.status === 'ACTIVE' ? 'Kích hoạt theo lịch' : form.status === 'PAUSED' ? 'Tạm dừng' : 'Bản nháp'}</Text></View>
      {!!form.perOrderCap.trim() && <View style={s.summaryRow}><Text style={s.hint}>Tối đa mỗi đơn</Text><Text style={s.summaryValue}>{programMoney(Number(form.perOrderCap))}</Text></View>}
      <Text style={s.hint}>Các cam kết hợp lệ trên đơn hàng đã phát sinh vẫn được giữ nguyên sau khi tạm dừng hoặc hết hạn.</Text>
    </View> : <>
      <View style={s.section}>
        <Text style={s.sectionTitle}>Thông tin chương trình</Text>
        <SponsorshipField label="Tên chương trình" placeholder="Ví dụ: Tài trợ hoa hồng tháng 12" value={form.name} onChange={field('name')} />
        <SponsorshipField multiline label="Mô tả và điều kiện áp dụng" placeholder="Nội dung và điều kiện của chương trình" value={form.description} onChange={field('description')} />
      </View>
      <View style={s.section}>
        <Text style={s.sectionTitle}>Mức tài trợ và ngân sách</Text>
        <View style={s.columns}>
          <View style={s.column}><SponsorshipField numeric label="Tỷ lệ sàn tài trợ (%)" placeholder="Tối đa 10%" value={form.rate} onChange={field('rate')} /></View>
          <View style={s.column}><SponsorshipField numeric label="Tổng ngân sách (đ)" placeholder="Nhập ngân sách" value={form.budget} onChange={field('budget')} /></View>
          <View style={s.column}><SponsorshipField numeric label="Tối đa mỗi đơn (đ, tùy chọn)" placeholder="Không giới hạn" value={form.perOrderCap} onChange={field('perOrderCap')} /></View>
        </View>
        <View style={s.note}><Info size={16} color={colors.primary} /><Text style={[s.hint, { flex: 1 }]}>Sàn tài trợ tối đa 10%, tách riêng với hoa hồng do shop chi trả.</Text></View>
      </View>
      <View style={s.section}>
        <Text style={s.sectionTitle}>Thời gian và phạm vi áp dụng</Text>
        <View style={s.columns}>
          <View style={s.column}><SponsorshipDateTimeField label="Bắt đầu" value={form.startsAt} onChange={field('startsAt')} /></View>
          <View style={s.column}><SponsorshipDateTimeField label="Kết thúc" value={form.endsAt} onChange={field('endsAt')} defaultValue={form.startsAt} /></View>
          <View style={s.column}><SponsorshipField numeric label="Độ ưu tiên" hint="Ưu tiên khi cùng mức tài trợ" value={form.priority} onChange={field('priority')} /></View>
        </View>
        <View style={s.columns}>
          <StoreSelect label="Trạng thái" value={form.status} options={[{ key: 'DRAFT', label: 'Bản nháp' }, { key: 'ACTIVE', label: 'Kích hoạt theo lịch' }, { key: 'PAUSED', label: 'Tạm dừng' }]} onChange={field('status')} />
          <StoreSelect label="Phạm vi" value={form.scope} options={Object.entries(scopeLabels).map(([key, label]) => ({ key, label }))} onChange={scope => { setForm(old => ({ ...old, scope, targetIds: [] })); setPage(1); setSearch(''); }} />
        </View>
        {form.scope !== 'ALL' && <View style={s.targets}>
          <SponsorshipField label="Tìm đối tượng áp dụng" value={search} onChange={value => { setSearch(value); setPage(1); }} />
          <Text style={s.hint}>Đã chọn {form.targetIds.length} đối tượng</Text>
          <ProgramState loading={targets.loading} error={targets.error} empty={!targets.loading && !targets.error && !targets.data?.items.length ? 'Không có kết quả phù hợp.' : undefined} retry={() => setRevision(v => v + 1)} />
          {targets.data?.items.map(target => <Pressable key={target.id} accessibilityRole="checkbox" accessibilityLabel={target.name} accessibilityState={{ checked: form.targetIds.includes(target.id) }} onPress={() => setForm(old => ({ ...old, targetIds: old.targetIds.includes(target.id) ? old.targetIds.filter(id => id !== target.id) : [...old.targetIds, target.id] }))} style={[s.row, { minHeight: 40 }]}><View style={[s.checkbox, form.targetIds.includes(target.id) && { borderColor: colors.primary, backgroundColor: colors.primarySoft }]}>{form.targetIds.includes(target.id) && <Check size={14} color={colors.primary} />}</View><Text style={[s.label, { flex: 1 }]}>{target.name}</Text></Pressable>)}
          <ProgramPager page={page} totalPages={targets.data?.totalPages ?? 0} onChange={setPage} />
          {!!form.targetIds.length && <ProgramButton secondary title="Bỏ chọn tất cả" onPress={() => setForm(old => ({ ...old, targetIds: [] }))} />}
        </View>}
      </View>
    </>}
  </SponsorshipDialog>;
}
const s = StyleSheet.create({
  section: { padding: 14, gap: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface },
  sectionTitle: { fontSize: 13, lineHeight: 19, fontWeight: '700', color: colors.text },
  field: { gap: 6, minWidth: 0 }, label: { fontSize: 12, lineHeight: 17, fontWeight: '600', color: colors.text },
  input: { minHeight: 40, paddingHorizontal: 11, paddingVertical: 9, borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.surface, color: colors.text, fontSize: 13, lineHeight: 19 },
  multiline: { minHeight: 72, textAlignVertical: 'top' }, hint: { color: colors.muted, fontSize: 11, lineHeight: 17 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 12 }, column: { flexGrow: 1, flexBasis: 180, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 }, note: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 10, borderRadius: 8, backgroundColor: colors.primarySoft },
  targets: { gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }, checkbox: { width: 20, height: 20, borderWidth: 1, borderColor: colors.border, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  programName: { fontSize: 16, lineHeight: 23, fontWeight: '700', color: colors.text }, summaryRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.border }, summaryValue: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: colors.text, flexShrink: 1 },
});
