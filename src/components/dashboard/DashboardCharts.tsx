import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { compact, formatDate, money, niceCeiling, number, smoothLine, statusColors, type TradingDay, type OrderStatus } from '../../features/dashboard';
import { DashboardPanel } from './DashboardPanel';

export function RevenueChart({ daily, style }: { daily: TradingDay[]; style?: StyleProp<ViewStyle> }) {
  const [width, setWidth] = useState(600);
  const [index, setIndex] = useState<number | null>(null);
  const selected = Math.min(index ?? daily.length - 1, daily.length - 1);
  const point = daily[selected];
  const empty = daily.every(d => d.gmv === 0 && d.platformRevenue === 0);
  const top = 24, bottom = 172, left = 42, right = width - 35;
  const maxRevenue = niceCeiling(Math.max(0, ...daily.flatMap(d => [d.gmv, d.platformRevenue])));
  const points = daily.map((d, i) => ({ x: daily.length === 1 ? (left + right) / 2 : left + (right - left) * i / (daily.length - 1), y: bottom - d.gmv / maxRevenue * (bottom - top) }));
  const path = smoothLine(points);
  const barWidth = Math.min(26, (right - left) / Math.max(daily.length, 1) * 0.42);
  const labelStep = Math.max(1, Math.ceil(daily.length / (width < 400 ? 4 : 7)));
  return <DashboardPanel style={style} title="Giá trị giao dịch & doanh thu của sàn">
    <View onLayout={e => setWidth(Math.max(220, e.nativeEvent.layout.width))} style={styles.chart}>
      <Svg width="100%" height={202} viewBox={`0 0 ${width} 202`} aria-hidden>
        <Defs><LinearGradient id="revenueArea" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FF353E" stopOpacity={0.43} /><Stop offset="1" stopColor="#FF535B" stopOpacity={0.08} /></LinearGradient></Defs>
        {[0, 1, 2, 3, 4].map(i => { const y = bottom - i / 4 * (bottom - top); return <G key={i}><Line x1={left} x2={right} y1={y} y2={y} stroke="#EEEFF3" strokeWidth={1} /><SvgText x={left - 8} y={y + 3} textAnchor="end" fill="#7D7D88" fontSize={9}>{compact(maxRevenue * i / 4)}</SvgText></G>; })}
        {!empty && <Path d={`${path} L ${points[points.length - 1].x} ${bottom} L ${points[0].x} ${bottom} Z`} fill="url(#revenueArea)" />}
        {daily.map((d, i) => <G key={d.date}>
          <Rect x={points[i].x - barWidth / 2} y={bottom - d.platformRevenue / maxRevenue * (bottom - top)} width={barWidth} height={d.platformRevenue / maxRevenue * (bottom - top)} rx={3} fill="#FFCED2" fillOpacity={0.8} />
          {(i % labelStep === 0 || i === daily.length - 1) && <SvgText x={points[i].x} y={190} textAnchor="middle" fill="#777781" fontSize={9}>{formatDate(d.date).slice(0, 5)}</SvgText>}
        </G>)}
        {!empty && <><Path d={path} stroke="#F62535" strokeWidth={2.2} fill="none" />{points.map((p, i) => <G key={daily[i].date}>
          <Circle cx={p.x} cy={p.y} r={i === selected ? 5 : 3} fill={i === selected ? '#F62535' : '#FFFFFF'} stroke="#F62535" strokeWidth={1.4} />
        </G>)}</>}
      </Svg>
      {!empty && points.map((p, i) => <Pressable key={daily[i].date} accessible={false} aria-hidden focusable={false} tabIndex={-1} onPress={() => setIndex(i)} onHoverIn={() => setIndex(i)} style={{ position: 'absolute', left: p.x - 14, top: p.y - 14, width: 28, height: 28 }} />)}
      {point && !empty && <View pointerEvents="none" accessibilityLiveRegion="polite" style={[styles.tooltip, { left: Math.max(42, Math.min(width - 155, points[selected].x - 75)), top: Math.max(0, Math.min(95, points[selected].y - 70)) }]}>
        <Text style={styles.tooltipDate}>{formatDate(point.date)}</Text><Text style={styles.tooltipText}>GMV: {money(point.gmv)}</Text><Text style={styles.tooltipText}>Doanh thu sàn: {money(point.platformRevenue)}</Text>
      </View>}
      {empty && <View style={styles.emptyChart}><Text style={styles.emptyText}>Chưa có giao dịch trong khoảng thời gian này</Text></View>}
    </View>
    <View style={styles.chartFooter}><View style={styles.legend}><View style={styles.lineKey} /><Text style={styles.legendText}>Giá trị giao dịch (GMV)</Text><View style={styles.barKey} /><Text style={styles.legendText}>Doanh thu sàn</Text></View>
      <View style={styles.chartNavigation}><Pressable accessibilityRole="button" accessibilityLabel="Xem ngày trước trên biểu đồ" disabled={selected <= 0} onPress={() => setIndex(selected - 1)} style={styles.arrow}><ChevronLeft size={15} color={selected <= 0 ? '#D6D6DE' : '#666672'} /></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Xem ngày tiếp trên biểu đồ" disabled={selected >= daily.length - 1} onPress={() => setIndex(selected + 1)} style={styles.arrow}><ChevronRight size={15} color={selected >= daily.length - 1 ? '#D6D6DE' : '#666672'} /></Pressable></View>
    </View>
    <Text style={styles.chartNote}>GMV từ đơn hoàn tất; doanh thu sàn từ phí đối soát, loại trừ đơn hoàn tiền.</Text>
  </DashboardPanel>;
}

export function StatusChart({ statuses, onSelect, title = 'Trạng thái đơn hàng', caption = 'Đơn hàng', palette = statusColors, style }: { statuses: OrderStatus[]; onSelect: (key: string) => void; title?: string; caption?: string; palette?: Record<string, string>; style?: StyleProp<ViewStyle> }) {
  const total = statuses.reduce((sum, status) => sum + status.count, 0);
  const circumference = Math.PI * 100;
  return <DashboardPanel title={title} style={style}><View style={styles.statusBody}>
    <View style={styles.donut} accessibilityLabel={`${number(total)} ${caption.toLowerCase()}`}>
      <Svg width={120} height={120} viewBox="0 0 142 142" aria-hidden><Circle cx={71} cy={71} r={50} fill="none" stroke="#F0F0F5" strokeWidth={19} />
        {statuses.map((status, i) => { const length = total ? status.count / total * circumference : 0; const start = total ? statuses.slice(0, i).reduce((sum, s) => sum + s.count, 0) / total * circumference : 0; return <Circle key={status.key} cx={71} cy={71} r={50} fill="none" stroke={palette[status.key] ?? '#DADBE2'} strokeWidth={19} strokeDasharray={`${length} ${circumference}`} strokeDashoffset={-start} transform="rotate(-90 71 71)" />; })}
      </Svg><View pointerEvents="none" style={styles.donutCenter}><Text style={styles.total}>{number(total)}</Text><Text style={styles.donutCaption}>{caption}</Text></View>
    </View>
    <View style={styles.statusLegend}>{statuses.map(status => <Pressable key={status.key} accessibilityRole="button" accessibilityLabel={`${status.label}: ${number(status.count)} ${caption.toLowerCase()}. Xem danh sách.`} onPress={() => onSelect(status.key)} style={({ pressed }) => [styles.statusRow, pressed && { opacity: 0.6 }]}>
      <View style={[styles.dot, { backgroundColor: palette[status.key] }]} /><Text style={styles.statusLabel}>{status.label}</Text><Text style={styles.statusCount}>{number(status.count)} <Text style={styles.statusPercent}>({number(total ? status.count / total * 100 : 0, 1)}%)</Text></Text>
    </Pressable>)}</View>
  </View>{total === 0 && <Text style={styles.chartNote}>Chưa có đơn hàng trong kỳ đã chọn.</Text>}</DashboardPanel>;
}
const styles = StyleSheet.create({
  chart: { width: '100%', minHeight: 202 },
  tooltip: { position: 'absolute', backgroundColor: '#E71929', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, boxShadow: '0px 4px 10px rgba(218, 20, 42, 0.14)' },
  tooltipDate: { color: '#FFFFFF', fontSize: 10, fontWeight: '600', marginBottom: 3 },
  tooltipText: { color: '#FFFFFF', fontSize: 10, lineHeight: 14 },
  chartFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', flex: 1, gap: 7, alignItems: 'center' },
  legendText: { fontSize: 10, color: '#747481', marginRight: 8 },
  lineKey: { width: 15, height: 2, backgroundColor: '#F62535' },
  barKey: { width: 9, height: 10, borderRadius: 2, backgroundColor: '#FFC9CE' },
  chartNote: { fontSize: 10, lineHeight: 15, color: '#8A8994', marginTop: 4 },
  chartNavigation: { flexDirection: 'row' },
  arrow: { width: 36, height: 32, justifyContent: 'center', alignItems: 'center' },
  emptyChart: { position: 'absolute', left: 42, right: 35, top: 62, alignItems: 'center', padding: 16 },
  emptyText: { fontSize: 12, color: '#8A8994', textAlign: 'center', lineHeight: 20 },
  statusBody: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', columnGap: 6, rowGap: 10, paddingVertical: 14, minHeight: 207 },
  donut: { width: 120, height: 120 },
  donutCenter: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'center', alignItems: 'center' },
  total: { fontSize: 24, fontWeight: '800', color: '#191A20' },
  donutCaption: { fontSize: 11, color: '#696975', marginTop: 3 },
  statusLegend: { flex: 1, minWidth: 110, gap: 5 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 28 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusLabel: { flex: 1, fontSize: 11, color: '#686875' },
  statusCount: { fontSize: 11, color: '#25252C', fontWeight: '700' },
  statusPercent: { fontWeight: '400', color: '#777783', fontSize: 10 },
});
