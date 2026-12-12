export function orderStatusInfo(status: string) {
  const labels: Record<string, string> = { PENDING: 'Chờ xác nhận', AWAITING_PAYMENT: 'Chờ thanh toán', CONFIRMED: 'Đã xác nhận', READY: 'Chờ giao hàng', READY_TO_SHIP: 'Chờ giao hàng', SHIPPING: 'Đang giao', DELIVERED: 'Hoàn thành', COMPLETED: 'Hoàn thành', CANCELLED: 'Đã hủy', REFUNDED: 'Đã hoàn tiền', RETURN_REQUESTED: 'Yêu cầu trả hàng', DELIVERY_FAILED: 'Giao thất bại do sự cố', RETURNED: 'Đã trả hàng' };
  const tone = ['COMPLETED', 'DELIVERED'].includes(status) ? 'success' : ['CANCELLED', 'REFUNDED', 'RETURNED', 'DELIVERY_FAILED'].includes(status) ? 'danger' : status === 'SHIPPING' ? 'info' : 'pending';
  return { label: labels[status] ?? (status || '—'), tone } as const;
}
export function paymentStatusLabel(status: string) {
  return ({ PENDING: 'Chờ thanh toán', UNPAID: 'Chưa thanh toán', PAID: 'Đã thanh toán', REFUNDED: 'Đã hoàn tiền', PARTIALLY_REFUNDED: 'Hoàn tiền một phần', FAILED: 'Thanh toán lỗi', CANCELLED: 'Đã hủy' } as Record<string, string>)[status] ?? (status || '—');
}
export function paymentMethodLabel(method: string) {
  return ({ COD: 'Tiền mặt · COD', BANK_TRANSFER: 'Chuyển khoản', BANK: 'Chuyển khoản', VNPAY: 'VNPay', MOMO: 'MoMo', WALLET: 'Ví điện tử' } as Record<string, string>)[method] ?? (method || '—');
}
export function orderTime(value: string) {
  return new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(value)).replace(',', '');
}
