import { useState } from 'react';
import { Landmark } from 'lucide-react-native';
import { Image, View } from 'react-native';
import { selectedWalletBank } from '../../features/wallet-bank-selection';
import { colors } from '../../theme';

export function WalletBankLogo({ name }: { name: string }) {
  const bank = selectedWalletBank(name);
  return <Logo key={bank?.code ?? name} uri={bank?.logo} name={bank?.shortName ?? name} />;
}

function Logo({ uri, name }: { uri?: string; name: string }) {
  const [failed, setFailed] = useState(false);
  return <View style={{ width: 40, height: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border, borderRadius: 5 }}>
    {uri && !failed ? <Image accessibilityLabel={`Logo ${name}`} source={{ uri }} resizeMode="contain" onError={() => setFailed(true)} style={{ width: 34, height: 24 }} /> : <Landmark size={17} color={colors.muted} />}
  </View>;
}
