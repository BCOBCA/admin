const carrierStatuses: Record<string, string> = {
  ready_to_pick: 'Chờ lấy hàng', picking: 'Đang đến lấy hàng', money_collect_picking: 'Thu tiền khi lấy hàng',
  picked: 'Đã lấy hàng', storing: 'Hàng đang ở kho', sorting: 'Đang phân loại hàng', transporting: 'Đang vận chuyển',
  delivering: 'Đang giao hàng', money_collect_delivering: 'Thu tiền khi giao hàng', delivered: 'Giao hàng thành công',
  delivery_fail: 'Giao hàng chưa thành công', waiting_to_return: 'Chờ hoàn hàng', return: 'Đã yêu cầu hoàn hàng',
  return_transporting: 'Đang vận chuyển hàng hoàn', return_sorting: 'Đang phân loại hàng hoàn', returning: 'Đang hoàn hàng',
  return_fail: 'Hoàn hàng chưa thành công', returned: 'Đã hoàn hàng', cancel: 'Vận đơn đã hủy', exception: 'Vận đơn gặp sự cố',
  lost: 'Thất lạc hàng', damage: 'Hàng hư hỏng', scrap: 'Hàng đã tiêu hủy',
};
export function shipmentStatus(status: string) {
  return carrierStatuses[status] ?? ({ PENDING: 'Chờ vận chuyển', READY: 'Chờ giao hàng', READY_TO_SHIP: 'Chờ giao hàng', SHIPPING: 'Đang giao hàng', DELIVERED: 'Đã giao hàng', COMPLETED: 'Hoàn thành', CANCELLED: 'Đã hủy' } as Record<string, string>)[status] ?? (status || '—');
}
export function orderHistoryStatus(status: string) {
  return status.startsWith('GHN:') ? shipmentStatus(status.slice(4)) : undefined;
}
