import { Fragment as ReactFragment, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { ChartColumn } from 'lucide-react-native';
import type { WalletDay } from '../../features/platform-wallet';
import { compact } from '../../features/dashboard';
import { colors } from '../../theme';
import { green, w } from './WalletUI';

export function WalletChart({ days }: { days: WalletDay[] }) {
  const [width, setWidth] = useState(650);
  if (!days.some(d => d.income || d.cost)) return <View style={[w.empty, { height: 170 }]}><ChartColumn size={28} color="#C9CBD4" /><Text style={w.strong}>Chưa có thu chi trong khoảng ngày này</Text><Text style={w.emptyText}>Thu nhập và chi phí được ghi nhận sẽ hiển thị tại đây.</Text></View>;
  const data = days.map((d, i) => ({ ...d, result: days.slice(0, i + 1).reduce((sum, day) => sum + day.income - day.cost, 0) }));
  const values = data.flatMap(d => [d.income, d.cost, d.result]);
  const low = Math.min(0, ...values), high = Math.max(1, ...values), span = high - low;
  const left = 52, right = width - 15, top = 10, bottom = 130, step = (right - left) / data.length;
  const y = (value: number) => bottom - (value - low) / span * (bottom - top), x = (i: number) => left + (i + .5) * step;
  return <View style={{ gap: 8 }}>
    <View onLayout={e => setWidth(Math.max(240, e.nativeEvent.layout.width))}>
      <Svg width="100%" height={158} viewBox={`0 0 ${width} 158`} accessibilityLabel="Biểu đồ thu nhập, chi phí và kết quả lũy kế trong kỳ">
        {[0, .25, .5, .75, 1].map(f => { const value = low + span * f; return <ReactFragment key={f}><Line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke="#EEEFF4" /><SvgText x={left - 7} y={y(value) + 3} textAnchor="end" fontSize={9} fill={colors.muted}>{value < 0 ? '−' : ''}{compact(Math.abs(value))}</SvgText></ReactFragment>; })}
        {data.map((d, i) => <ReactFragment key={d.date}>
          <Rect x={x(i) - step * .31} y={Math.min(y(d.income), y(0))} width={Math.max(1, step * .24)} height={Math.max(0, Math.abs(y(0) - y(d.income)))} rx={1} fill="#48AF77" />
          <Rect x={x(i) + step * .03} y={Math.min(y(d.cost), y(0))} width={Math.max(1, step * .24)} height={Math.max(0, Math.abs(y(0) - y(d.cost)))} rx={1} fill="#EB8584" />
          {(i % Math.max(1, Math.ceil(data.length / (width < 400 ? 4 : 9))) === 0 || i === data.length - 1) && <SvgText x={x(i)} y={150} textAnchor="middle" fontSize={9} fill={colors.muted}>{d.date.slice(8)}/{d.date.slice(5, 7)}</SvgText>}
        </ReactFragment>)}
        <Polyline points={data.map((d, i) => `${x(i)},${y(d.result)}`).join(' ')} fill="none" stroke={colors.primary} strokeWidth={2} />
        {data.filter((_, i) => data.length < 45 || i % 3 === 0).map(d => <Circle key={d.date} cx={x(data.indexOf(d))} cy={y(d.result)} r={2.5} fill="#FFF" stroke={colors.primary} strokeWidth={1.3} />)}
      </Svg>
    </View>
    <View style={[w.row, { justifyContent: 'center', flexWrap: 'wrap', gap: 18 }]}>{[['Thu nhập sàn', green], ['Chi phí sàn', '#EB8584'], ['Kết quả lũy kế', colors.primary]].map(([label, color]) => <View key={label} style={w.row}><View style={{ width: 9, height: 9, borderRadius: 2, backgroundColor: color }} /><Text style={w.label}>{label}</Text></View>)}</View>
  </View>;
}
