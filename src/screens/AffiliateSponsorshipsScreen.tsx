import { useState } from 'react';
import { Text, View } from 'react-native';
import { StoreSelect } from '../components/stores/StoreControls';
import { ProgramButton, ProgramField, ProgramPage, ProgramPager, ProgramPanel, ProgramState, p, useProgramResource } from '../components/programs/ProgramUi';
import { SponsorshipForm } from '../components/programs/SponsorshipForm';
import { affiliatePercent, readAffiliatePage, type Sponsorship } from '../features/affiliate-management';
import { programMoney, programStatus } from '../features/referral-program';

const readSponsorships = (value: unknown) => readAffiliatePage<Sponsorship>(value);
const scopeLabels: Record<string,string> = { ALL: 'Toàn sàn',CATEGORY: 'Danh mục',STORE: 'Cửa hàng',PRODUCT: 'Sản phẩm' };
export default function AffiliateSponsorshipsScreen() {
  const [search,setSearch] = useState(''),[status,setStatus] = useState(''),[page,setPage] = useState(1),[revision,setRevision] = useState(0),[editing,setEditing] = useState<Sponsorship | null | false>(false),[notice,setNotice] = useState('');
  const state = useProgramResource(`/admin/affiliate/sponsorships?search=${encodeURIComponent(search)}&status=${status}&page=${page}&pageSize=20`,readSponsorships,revision);
  const refresh = () => setRevision(v => v+1);
  return <ProgramPage title="Chương trình tài trợ Affiliate" subtitle="Bổ sung hoa hồng do sàn tài trợ theo ngân sách, lịch và phạm vi sản phẩm." action={<ProgramButton title="Tạo chương trình tài trợ" onPress={() => setEditing(null)} />}>
    <ProgramPanel><Text style={p.muted}>Sàn tài trợ tối đa 10%, shop tối đa 15%. Khi nhiều chương trình cùng áp dụng, hệ thống chọn mức tài trợ hợp lệ cao nhất, không cộng dồn. Ngân sách được giữ theo đơn hàng để bảo đảm cam kết.</Text></ProgramPanel>
    {!!notice && <Text accessibilityLiveRegion="polite" style={p.notice}>{notice}</Text>}
    <View style={[p.row,{ alignItems: 'flex-end' }]}><ProgramField label="Tìm chương trình" value={search} onChange={value => { setSearch(value); setPage(1); }} /><StoreSelect label="Trạng thái" value={status} options={[{ key: '',label: 'Tất cả' },...['DRAFT','SCHEDULED','ACTIVE','PAUSED','EXHAUSTED','ENDED'].map(key => ({ key,label: programStatus[key] }))]} onChange={value => { setStatus(value); setPage(1); }} /><ProgramButton secondary title="Làm mới" onPress={refresh} /></View>
    <ProgramState loading={state.loading} error={state.error} empty={!state.loading && !state.error && !state.data?.items.length ? 'Chưa có chương trình tài trợ phù hợp. Tạo bản nháp để cấu hình ngân sách.' : undefined} retry={refresh} />
    {state.data?.items.map(program => <ProgramPanel key={program.id}><View style={[p.row,{ justifyContent: 'space-between' }]}><View style={{ flex: 1,minWidth: 200,gap: 4 }}><Text style={p.heading}>{program.name}</Text><Text style={p.muted}>{programStatus[program.status] ?? program.status} · {scopeLabels[program.scope]}{program.scope === 'ALL' ? '' : ` · ${program.targetIds.length} đối tượng`} · Ưu tiên {program.priority}</Text></View><Text style={[p.heading,{ color: '#C62D36' }]}>+{affiliatePercent(program.rate)}</Text><ProgramButton secondary title="Chi tiết / chỉnh sửa" onPress={() => setEditing(program)} /></View><Text style={p.muted}>{program.description}</Text><Text style={p.muted}>{new Date(program.startsAt).toLocaleString('vi-VN',{ timeZone: 'Asia/Ho_Chi_Minh' })} – {new Date(program.endsAt).toLocaleString('vi-VN',{ timeZone: 'Asia/Ho_Chi_Minh' })}{program.perOrderCap === null ? '' : ` · Tối đa ${programMoney(program.perOrderCap)}/đơn`}</Text>
      <View style={p.row}>{[['Tổng ngân sách',program.budget],['Đã cam kết',program.committedAmount],['Đã quyết toán',program.settledAmount],['Còn lại',program.remainingAmount],['Đã giải phóng',program.releasedAmount]].map(([label,value]) => <View key={String(label)} style={{ flex: 1,minWidth: 120,gap: 5 }}><Text style={p.muted}>{label}</Text><Text style={p.label}>{programMoney(Number(value))}</Text></View>)}</View>
    </ProgramPanel>)}
    <ProgramPager page={page} totalPages={state.data?.totalPages ?? 0} onChange={setPage} />
    {editing !== false && <SponsorshipForm initial={editing} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); setNotice('Đã lưu chương trình tài trợ. Các đơn đã cam kết hợp lệ giữ nguyên quyền lợi.'); refresh(); }} />}
  </ProgramPage>;
}
