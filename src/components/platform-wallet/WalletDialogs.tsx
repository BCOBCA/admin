import { useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { StoreDialog } from '../stores/StoreControls';
import { api } from '../../services/api';
import { shippingCommandId } from '../../features/shipping-liability';
import { validateWalletAmount, walletTypeLabels, type WalletBank, type WalletRequest, type WalletRow, type WalletFunding } from '../../features/platform-wallet';
import { money } from '../../features/dashboard';
import { WalletButton, w } from './WalletUI';
import { WalletBankSelect } from './WalletBankSelect';

export type WalletDialog = { kind: 'bank' } | { kind: 'TOPUP' | 'WITHDRAW' | 'EXPENSE' } | { kind: 'confirm' | 'cancel'; request: WalletRequest } | { kind: 'detail'|'reverse'|'receipt'|'recovery'; row: WalletRow } | {kind:'fund';funding:WalletFunding};
export function WalletDialogs({ dialog: initialDialog, bank, available, onClose, onSaved }: { dialog: WalletDialog; bank: WalletBank; available: number; onClose: () => void; onSaved: () => void }) {
  const [dialog,setDialog]=useState(initialDialog);
  const [amount, setAmount] = useState(''), [note, setNote] = useState(''), [reference, setReference] = useState(''), [draft, setDraft] = useState(bank), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [evidence,setEvidence]=useState(''),[correction,setCorrection]=useState(false);
  const pending = useRef(false), command = useRef<string | null>(null);
  const labels: Record<string, string> = { recovery:'Đối chiếu tiền sau điều chỉnh',reverse:'Đảo giao dịch thủ công',receipt:'Xác nhận tiền thực nhận',fund:'Cấp ngân sách đã đối chiếu',bank: 'Ngân hàng nhận tiền', TOPUP: 'Nạp tiền vào ví sàn', WITHDRAW: 'Rút tiền về ngân hàng', EXPENSE: 'Ghi nhận khoản chi khác', confirm: 'Xác nhận giao dịch ngân hàng', cancel: 'Hủy yêu cầu', detail: 'Chi tiết giao dịch' };
  const submit = async () => {
    if (pending.current) return;
    setError('');
    if (dialog.kind === 'bank' && !draft.bankName.trim()) { setError('Chọn ngân hàng nhận tiền.'); return; }
    if (['TOPUP', 'WITHDRAW', 'EXPENSE'].includes(dialog.kind)) {
      const invalid = validateWalletAmount(amount); if (invalid) { setError(invalid); return; }
      if (!note.trim()) { setError('Nhập nội dung giao dịch.'); return; }
      if (dialog.kind !== 'TOPUP' && Number(amount) > available) { setError('Số dư khả dụng không đủ.'); return; }
    }
    if (dialog.kind === 'confirm' && !reference.trim()) { setError('Nhập mã giao dịch ngân hàng thực tế.'); return; }
    pending.current = true; setBusy(true);
    try {
      if(dialog.kind==='recovery')await api.request('/admin/platform-wallet/cash-receipts','POST',{kind:correction?'MANUAL_CORRECTION':'MANUAL_RECOVERY',sourceReference:dialog.row.id,amount:Number(amount),bankReference:reference.trim(),evidenceReference:evidence.trim(),note:note.trim()});
      else if(dialog.kind==='reverse')await api.request(`/admin/platform-wallet/entries/${dialog.row.id}/reverse`,'POST',{reason:note.trim()});
      else if(dialog.kind==='receipt')await api.request('/admin/platform-wallet/cash-receipts','POST',{kind:dialog.row.type==='INCOME'?'FEE':'COST_RECOVERY',sourceReference:dialog.row.reference,amount:Number(amount),bankReference:reference.trim()});
      else if(dialog.kind==='fund')await api.request(`/admin/platform-wallet/funding/${dialog.funding.kind}/${dialog.funding.id}`,'POST');
      else if (dialog.kind === 'bank') await api.request('/admin/platform-wallet/bank', 'PUT', draft);
      else if (dialog.kind === 'confirm') await api.request(`/admin/platform-wallet/requests/${dialog.request.id}/confirm`, 'POST', { transferReference: reference.trim() });
      else if (dialog.kind === 'cancel') await api.request(`/admin/platform-wallet/requests/${dialog.request.id}/cancel`, 'POST');
      else if (dialog.kind !== 'detail') {
        command.current ??= shippingCommandId();
        await api.request('/admin/platform-wallet/requests', 'POST', { commandId: command.current, kind: dialog.kind, amount: Number(amount), note: note.trim() }, command.current);
      }
      onSaved(); onClose();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không thực hiện được giao dịch. Vui lòng thử lại.'); }
    finally { pending.current = false; setBusy(false); }
  };
  const field = (label: string, value: string, onChangeText: (value: string) => void, numeric = false) => <View style={w.field}><Text style={w.strong}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} editable={!busy} keyboardType={numeric ? 'numeric' : 'default'} maxLength={label.includes('Nội dung') ? 1000 : 150} style={w.input} /></View>;
  return <StoreDialog visible title={labels[dialog.kind]} onClose={() => { if (!pending.current) onClose(); }}><View style={w.form}>
    {dialog.kind==='recovery'?<><Text style={w.text}>Còn được đối chiếu: {money(Math.max(0,-dialog.row.cashDelta-(dialog.row.verifiedRecovery??0)))}. Chỉ xác nhận phần có chứng từ ngân hàng; các lần đối chiếu dùng chung giới hạn của giao dịch gốc.</Text><Pressable accessibilityRole="checkbox" accessibilityState={{checked:correction}} onPress={()=>setCorrection(v=>!v)}><Text style={w.strong}>{correction?'☑':'☐'} Điều chỉnh ghi nhầm, ngân hàng chưa thực chi</Text></Pressable><Text style={w.label}>{correction?'Đối chiếu sao kê xác minh khoản ghi nhầm chưa bị trừ thực tế.':'Xác nhận tiền thực đã thu hồi vào ngân hàng sau khoản chi/rút.'}</Text>{field('Số tiền xác minh (VNĐ)',amount,setAmount,true)}{field('Mã đối chiếu ngân hàng duy nhất',reference,setReference)}{field('Tham chiếu chứng từ ngân hàng',evidence,setEvidence)}{field('Lý do và kết quả đối chiếu',note,setNote)}</>:dialog.kind==='fund'?<><Text style={w.strong}>{dialog.funding.label}</Text><Text style={w.text}>Cấp ngân sách từ tiền đã đối chiếu ngân hàng. Hệ thống kiểm tra số dư và giữ phần còn phải tài trợ; không tự bổ sung vốn.</Text></>:dialog.kind==='reverse'?<><Text style={w.text}>Đảo một lần giao dịch {money(dialog.row.amount)}. Giao dịch gốc và lý do được giữ trong lịch sử. Đảo khoản chi/rút chỉ điều chỉnh sổ; cần xác minh thu hồi hoặc chứng từ ghi nhầm trước khi tiền được phép chi trở lại.</Text>{field('Lý do điều chỉnh',note,setNote)}</>:dialog.kind==='receipt'?<><Text style={w.text}>Đối chiếu tiền đã vào ngân hàng với nguồn {dialog.row.reference}. Thao tác chỉ tăng tiền có thể chi, không ghi thêm doanh thu.</Text>{field('Tiền thực nhận (VNĐ)',amount,setAmount,true)}{field('Mã giao dịch ngân hàng',reference,setReference)}</>:dialog.kind === 'bank' ? <><WalletBankSelect value={draft.bankName} onChange={bankName => setDraft(b => ({ ...b, bankName }))} disabled={busy} />{field('Số tài khoản', draft.accountNumber, accountNumber => setDraft(b => ({ ...b, accountNumber })), true)}{field('Tên chủ tài khoản', draft.accountHolder, accountHolder => setDraft(b => ({ ...b, accountHolder })))}<Text style={w.label}>Lưu thông tin tài khoản nhận tiền. Hệ thống chưa xác minh tự động với ngân hàng.</Text></>
      : dialog.kind === 'detail' ? <>{[['Mã giao dịch', dialog.row.id], ['Loại', walletTypeLabels[dialog.row.type] ?? dialog.row.type], ['Nội dung', dialog.row.description], ['Tham chiếu', dialog.row.reference], ['Thời gian', new Date(dialog.row.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })], ['Số tiền', money(dialog.row.amount)], ['Biến động tổng số dư', money(dialog.row.cashDelta)], ['Biến động tạm giữ', money(dialog.row.heldDelta)], ['Biến động khả dụng', money(dialog.row.cashDelta - dialog.row.heldDelta)], ['Trạng thái', dialog.row.isReversed?'Đã đảo sổ':'Đã ghi nhận'], ['Tiền thu hồi / sửa sai đã xác minh', money(dialog.row.verifiedRecovery??0)]].map(([label, value]) => <View key={label} style={w.field}><Text style={w.label}>{label}</Text><Text selectable style={w.text}>{value}</Text></View>)}</>
        : dialog.kind === 'confirm' || dialog.kind === 'cancel' ? <><Text style={w.text}>{dialog.request.kind === 'TOPUP' ? 'Nạp tiền' : dialog.request.kind === 'EXPENSE' ? 'Chi khác' : 'Rút tiền'} · {money(dialog.request.amount)}</Text><Text style={w.strong}>{dialog.request.note}</Text>
          <View style={w.notice}><Text style={w.text}>{dialog.kind === 'cancel' ? 'Chỉ hủy khi chắc chắn chưa chuyển/nhận tiền. Nếu chưa rõ kết quả, giữ nguyên yêu cầu để kiểm tra ngân hàng.' : dialog.request.kind === 'TOPUP' ? 'Chỉ xác nhận sau khi đã nhận đủ tiền vào tài khoản. Thao tác này sẽ cộng tiền vào ví.' : 'Bạn thực hiện chuyển khoản ngoài hệ thống rồi nhập mã giao dịch để xác nhận. Thao tác này không tự chuyển tiền ngân hàng.'}</Text></View>
          {dialog.request.kind === 'WITHDRAW' && <Text style={w.text}>{dialog.request.bank.bankName} · {dialog.request.bank.accountNumber}{'\n'}{dialog.request.bank.accountHolder}</Text>}
          {dialog.kind === 'confirm' && field('Mã giao dịch ngân hàng', reference, setReference)}</>
          : <><Text style={w.label}>Khả dụng hiện tại: <Text style={w.strong}>{money(available)}</Text></Text>{field('Số tiền (VNĐ)', amount, setAmount, true)}{field('Nội dung giao dịch', note, setNote)}<View style={w.notice}><Text style={w.text}>{dialog.kind === 'TOPUP' ? 'Tạo yêu cầu nạp trước. Sau khi chuyển tiền, xác nhận yêu cầu bằng mã giao dịch ngân hàng để cộng số dư.' : dialog.kind === 'EXPENSE' ? 'Số tiền được giữ khi tạo yêu cầu; ghi nhận chi sau khi xác nhận thanh toán thực tế. Không nhập lại chi phí đã tự ghi nhận từ đơn hàng.' : 'Số tiền được tạm giữ ngay khi tạo yêu cầu. Bạn chuyển khoản ngoài hệ thống và xác nhận sau khi chuyển thành công.'}</Text></View>{dialog.kind !== 'TOPUP' && <Text style={w.text}>Tài khoản nhận: {bank.accountNumber ? `${bank.bankName} · ${bank.accountNumber}\n${bank.accountHolder}` : 'Chưa thiết lập — vui lòng lưu ngân hàng trước.'}</Text>}</>}
    {!!error && <Text role="alert" style={w.error}>{error}</Text>}
    <View style={[w.row, { justifyContent: 'flex-end', paddingTop: 5 }]}>{dialog.kind==='detail'&&!dialog.row.isReversed&&['TOPUP','WITHDRAW','EXPENSE'].includes(dialog.row.type)&&<WalletButton label="Điều chỉnh đảo" secondary onPress={()=>setDialog({kind:'reverse',row:dialog.row})}/>}{dialog.kind==='detail'&&['INCOME','COST'].includes(dialog.row.type)&&dialog.row.amount>0&&<WalletButton label="Xác nhận thực nhận" secondary onPress={()=>setDialog({kind:'receipt',row:dialog.row})}/>}{dialog.kind==='detail'&&dialog.row.isReversed&&['WITHDRAW','EXPENSE'].includes(dialog.row.type)&&-dialog.row.cashDelta>(dialog.row.verifiedRecovery??0)&&<WalletButton label="Đối chiếu thu hồi / ghi nhầm" secondary onPress={()=>setDialog({kind:'recovery',row:dialog.row})}/>}<WalletButton label={dialog.kind === 'detail' ? 'Đóng' : 'Quay lại'} secondary disabled={busy} onPress={onClose} />{dialog.kind !== 'detail' && <WalletButton label={busy ? 'Đang xử lý…' : dialog.kind === 'bank' ? 'Lưu tài khoản' : dialog.kind === 'confirm' ? 'Xác nhận đã đối chiếu' : dialog.kind === 'cancel' ? 'Xác nhận hủy' : dialog.kind === 'reverse' ? 'Xác nhận đảo' : dialog.kind === 'recovery' ? 'Xác nhận tiền đã đối chiếu' : dialog.kind === 'receipt' ? 'Xác nhận thực nhận' : dialog.kind === 'fund' ? 'Xác nhận cấp ngân sách' : 'Tạo yêu cầu'} disabled={busy} onPress={() => void submit()} />}</View>
  </View></StoreDialog>;
}
