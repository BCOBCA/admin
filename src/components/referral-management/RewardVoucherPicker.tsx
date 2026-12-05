import { useState } from 'react';
import { Check, Plus, Search } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { readVoucherSearch, voucherSearchPath } from '../../features/referral-voucher-search';
import { programMoney } from '../../features/referral-program';
import { ProgramField, ProgramPager, ProgramState, p, useProgramResource } from '../programs/ProgramUi';
import { PolicyActionButton } from './PolicyActionButton';
import type { RewardVoucherOption } from '../programs/ReferralRankBundleEditor';
import { StoreDialog, StoreSelect } from '../stores/StoreControls';

export function RewardVoucherPicker({ onSelect, onClose, onCreate }: { onSelect: (voucher: RewardVoucherOption) => void; onClose: () => void; onCreate: () => void }) {
  const [search,setSearch] = useState(''),[submitted,setSubmitted] = useState(''),[page,setPage] = useState(1),[privateOnly,setPrivateOnly] = useState(false),[revision,setRevision] = useState(0);
  const data = useProgramResource(voucherSearchPath(submitted,page,privateOnly),readVoucherSearch,revision);
  return <StoreDialog visible title="Tìm voucher cho mốc thưởng" maxWidth={780} onClose={onClose}><View style={{ gap: 14 }}>
    <View style={[p.row,{ alignItems: 'flex-end' }]}><ProgramField label="Tên hoặc mã voucher" value={search} onChange={setSearch} /><PolicyActionButton icon={Search} title="Tìm kiếm" onPress={() => { setSubmitted(search); setPage(1); setRevision(value => value+1); }} /></View>
    <View style={[p.row,{ justifyContent: 'space-between' }]}><StoreSelect label="Nguồn" value={privateOnly ? 'private' : 'all'} options={[{ key: 'private',label: 'Mẫu thưởng cũ' },{ key: 'all',label: 'Thêm voucher sàn' }]} onChange={value => { setPrivateOnly(value === 'private'); setPage(1); }} /><PolicyActionButton icon={Plus} title="Nhập phần thưởng riêng" onPress={onCreate} /></View>
    <ProgramState loading={data.loading} error={data.error} retry={() => setRevision(value => value+1)} />
    {data.data?.items.map(voucher => <View key={voucher.id} style={[p.line,{ paddingVertical: 10 }]}><View style={[p.row,{ justifyContent: 'space-between' }]}><View style={{ flexGrow: 1,flexShrink: 1,flexBasis: 160,minWidth: 0,gap: 4 }}><Text style={p.label}>{voucher.name}</Text><Text style={p.muted}>{voucher.code} · {voucher.isPrivate ? 'Mẫu riêng' : 'Voucher sàn'}</Text><Text style={p.label}>{programMoney(voucher.value)} · Đơn từ {programMoney(voucher.minOrderAmount)}</Text></View><PolicyActionButton icon={Check} primary label="Chọn" title={`Chọn voucher ${voucher.name}`} onPress={() => onSelect(voucher)} /></View></View>)}
    {data.data?.totalItems === 0 && <Text style={p.muted}>Không tìm thấy voucher. Thử tên/mã khác hoặc nhập phần thưởng riêng.</Text>}
    {data.data && <><Text style={p.muted}>{data.data.totalItems} kết quả · Trang {page}/{Math.max(1,data.data.totalPages)} · Tối đa 20 mẫu mỗi trang</Text><ProgramPager page={page} totalPages={data.data.totalPages} onChange={setPage} /></>}
  </View></StoreDialog>;
}
