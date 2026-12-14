import { useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react-native';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { searchWalletBanks, selectedWalletBank } from '../../features/wallet-bank-selection';
import { colors } from '../../theme';
import { w } from './WalletUI';
import { WalletBankLogo } from './WalletBankLogo';

export function WalletBankSelect({ value, onChange, disabled }: { value: string; onChange: (value: string) => void; disabled: boolean }) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState('');
  const selected = selectedWalletBank(value), choices = searchWalletBanks(query);
  const label = selected?.shortName || value || 'Chọn ngân hàng';
  return <View style={w.field}>
    <Text style={w.strong}>Tên ngân hàng</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`Tên ngân hàng: ${label}`} accessibilityState={{ expanded: open && !disabled, disabled }} disabled={disabled}
      onPress={() => { setOpen(current => !current); setQuery(''); }} style={[w.input, w.between, { flexWrap: 'nowrap', opacity: disabled ? .6 : 1 }]}>
      {selected && <WalletBankLogo name={selected.code} />}<Text numberOfLines={1} style={[w.text, { flex: 1, color: value ? colors.text : colors.muted }]}>{label}</Text><ChevronDown size={14} color={colors.muted} />
    </Pressable>
    {open && !disabled && <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 7, overflow: 'hidden', backgroundColor: colors.surface }}>
      <View style={[w.row, { padding: 8 }]}><Search size={14} color={colors.muted} /><TextInput autoFocus accessibilityLabel="Tìm ngân hàng" placeholder="Tìm tên hoặc mã ngân hàng" placeholderTextColor={colors.muted} value={query} onChangeText={setQuery} style={[w.input, { flex: 1, minHeight: 34 }]} /></View>
      <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{ maxHeight: 224 }}>
        {choices.map(bank => <Pressable key={bank.bin} accessibilityRole="radio" accessibilityLabel={`${bank.shortName} — ${bank.name}`} accessibilityState={{ checked: selected?.bin === bank.bin }}
          onPress={() => { onChange(bank.shortName); setOpen(false); setQuery(''); }} style={({ pressed }) => [{ paddingHorizontal: 12, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: selected?.bin === bank.bin ? colors.primarySoft : pressed ? colors.background : colors.surface }]}>
          <WalletBankLogo name={bank.code} /><View style={{ flex: 1, gap: 2 }}><Text style={w.strong}>{bank.shortName}</Text><Text style={w.label}>{bank.name}</Text></View>{selected?.bin === bank.bin && <Check size={15} color={colors.primary} />}
        </Pressable>)}
        {!choices.length && <Text style={[w.label, { padding: 12 }]}>Không tìm thấy ngân hàng phù hợp.</Text>}
      </ScrollView>
    </View>}
  </View>;
}
