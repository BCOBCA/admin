export type DateRange = { from: string; to: string };
export type Preset = 'today' | 'yesterday' | 'thisWeek' | 'week' | 'month' | 'thisMonth' | 'lastMonth' | 'quarter' | 'lastQuarter' | 'year' | 'lastYear' | 'custom';
export type Metric = { value: number; changePercent: number | null };
export type Day = { date: string; revenue: number; orders: number };
export type OrderStatus = { key: string; label: string; count: number };
export type RecentOrder = { id: string; code: string; storeName: string; buyerName: string; amount: number; status: string; createdAt: string };
export type TopProduct = { id: string; name: string; imageUrl: string; price: number; sold: number };
export type TradingDay = { date: string; gmv: number; platformRevenue: number };
export type DashboardTask = { key: string; count: number | null };
export type Dashboard = DateRange & { totalUsers: Metric; totalStores: Metric; totalProducts: Metric; gmv: Metric; platformRevenue: Metric; tradingDaily: TradingDay[]; storeStatuses: OrderStatus[]; tasks: DashboardTask[]; revenue: Metric; orders: Metric; cancellationRate: Metric; newUsers: Metric; activeStores: Metric; activeProducts: Metric; daily: Day[]; statuses: OrderStatus[]; recentOrders: RecentOrder[]; topProducts: TopProduct[] };
export const presetLabels: Record<Preset, string> = { yesterday:'Hôm qua', thisWeek:'Tuần này', today: 'Hôm nay', week: '7 ngày qua', month: '30 ngày qua', thisMonth: 'Tháng này', lastMonth:'Tháng trước', quarter:'Quý này', lastQuarter:'Quý trước', year:'Năm này', lastYear:'Năm trước', custom: 'Tùy chọn' };
export const statusColors: Record<string, string> = { pending: '#DADBE2', processing: '#347DF5', shipping: '#FFAD1F', completed: '#53C77C', cancelled: '#F21D2F' };

export function vietnamToday(now = new Date()) { return new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 10); }
export function addDays(date: string, count: number) { return new Date(Date.parse(`${date}T00:00:00Z`) + count * 86400000).toISOString().slice(0, 10); }
export function dateRange(preset: Preset, now = new Date()): DateRange {
  const to = vietnamToday(now);
  if(preset==='lastMonth'||preset==='lastQuarter'||preset==='lastYear'){
    const [year,month]=to.split('-').map(Number);
    const end=new Date(Date.UTC(preset==='lastYear'?year-1:year,preset==='lastYear'?11:preset==='lastQuarter'?Math.floor((month-1)/3)*3-1:month-2,1));
    const first=new Date(Date.UTC(end.getUTCFullYear(),preset==='lastYear'?0:preset==='lastQuarter'?end.getUTCMonth()-2:end.getUTCMonth(),1));
    return {from:first.toISOString().slice(0,10),to:new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).toISOString().slice(0,10)};
  }
  if(preset==='yesterday'){const day=addDays(to,-1);return {from:day,to:day};}
  if(preset==='thisWeek'){const weekday=new Date(to+'T00:00:00Z').getUTCDay();return {from:addDays(to,-((weekday+6)%7)),to};}
  if(preset==='quarter')return {from:`${to.slice(0,4)}-${String(Math.floor((Number(to.slice(5,7))-1)/3)*3+1).padStart(2,'0')}-01`,to};
  if(preset==='year')return {from:`${to.slice(0,4)}-01-01`,to};
  return { from: preset === 'week' ? addDays(to, -6) : preset === 'month' ? addDays(to, -29) : preset === 'thisMonth' ? `${to.slice(0, 7)}-01` : to, to };
}
export function dashboardDateRange(preset: Preset, now = new Date()): DateRange {
  const range = dateRange(preset, now);
  if (preset !== 'thisMonth') return range;
  const [year, month] = range.from.split('-').map(Number);
  return { ...range, to: new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10) };
}
export function dashboardRequestRange(range: DateRange, now = new Date()): DateRange | null {
  const today = vietnamToday(now);
  return range.from > today ? null : { from: range.from, to: range.to > today ? today : range.to };
}
export function validateRange(from: string, to: string, today = vietnamToday(), maxDays = 93) {
  const valid = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
  if (!valid(from) || !valid(to)) return 'Ngày không hợp lệ. Vui lòng chọn lại.';
  if (from > to) return 'Ngày kết thúc phải từ ngày bắt đầu trở đi.';
  if (from < '2000-01-01' || to > today) return 'Chọn ngày từ năm 2000 đến hôm nay.';
  if ((Date.parse(to) - Date.parse(from)) / 86400000 >= maxDays) return `Khoảng thời gian tối đa ${maxDays} ngày.`;
  return '';
}
export function formatDate(date: string) { const [year, month, day] = date.slice(0, 10).split('-'); return `${day}/${month}/${year}`; }
export const money = (value: number) => `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(Math.abs(value)<.005?0:value)} đ`;
export const number = (value: number, digits = 0) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(value);
export function compact(value: number) { return value >= 1e9 ? `${number(value / 1e9, 1)} tỷ` : value >= 1e6 ? `${number(value / 1e6, 1)}M` : value >= 1e3 ? `${number(value / 1e3, 1)}k` : number(value); }
export function niceCeiling(value: number) {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 5, 10].find(step => step * power >= value) ?? 10) * power;
}
export function smoothLine(points: { x: number; y: number }[]) {
  return points.map((p, i) => i === 0 ? `M ${p.x} ${p.y}` : `C ${(points[i - 1].x + p.x) / 2} ${points[i - 1].y} ${(points[i - 1].x + p.x) / 2} ${p.y} ${p.x} ${p.y}`).join(' ');
}
export function decodeDashboard(value: unknown): Dashboard {
  const data = value as Dashboard | null;
  const valid = !!data && !validateRange(data.from, data.to)
    && ['revenue', 'orders', 'cancellationRate', 'newUsers', 'activeStores', 'activeProducts', 'totalUsers', 'totalStores', 'totalProducts', 'gmv', 'platformRevenue'].every(key => {
      const metric = data[key as 'revenue']; return metric && Number.isFinite(metric.value) && (metric.changePercent === null || Number.isFinite(metric.changePercent));
    }) && ['daily', 'statuses', 'recentOrders', 'topProducts', 'tradingDaily', 'storeStatuses', 'tasks'].every(key => Array.isArray(data[key as 'daily']))
    && data.tradingDaily.every(day => day && typeof day.date === 'string' && !validateRange(day.date, day.date) && Number.isFinite(day.gmv) && Number.isFinite(day.platformRevenue))
    && data.storeStatuses.every(status => status && typeof status.key === 'string' && typeof status.label === 'string' && Number.isInteger(status.count) && status.count >= 0)
    && data.tasks.every(task => task && typeof task.key === 'string' && (task.count === null || Number.isInteger(task.count) && task.count >= 0))
    && data.daily.every(day => day && typeof day.date === 'string' && !validateRange(day.date, day.date) && Number.isFinite(day.revenue) && Number.isInteger(day.orders) && day.orders >= 0)
    && data.statuses.every(status => status && typeof status.key === 'string' && typeof status.label === 'string' && Number.isInteger(status.count) && status.count >= 0)
    && data.recentOrders.every(order => order && typeof order.id === 'string' && typeof order.code === 'string' && typeof order.storeName === 'string' && typeof order.buyerName === 'string' && typeof order.status === 'string' && Number.isFinite(order.amount) && Number.isFinite(Date.parse(order.createdAt)))
    && data.topProducts.every(product => product && typeof product.id === 'string' && typeof product.name === 'string' && typeof product.imageUrl === 'string' && Number.isFinite(product.price) && Number.isInteger(product.sold) && product.sold >= 0);
  if (!valid) throw new Error('Dữ liệu tổng quan không hợp lệ. Vui lòng thử lại.');
  return data;
}
