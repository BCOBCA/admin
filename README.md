# BCOBCA Admin

Dự án admin dùng Expo Router và TypeScript, cùng nền tảng với frontend và seller.
Có trang đăng nhập, quản lý phiên và Tổng quan hệ thống với dữ liệu thống kê qua API. Header sáng có menu tài khoản; sidebar chuyển giữa các trang quản trị. Các trang nghiệp vụ còn lại vẫn là khung trống.

## Chạy dự án

```powershell
cd admin
npm install
npm run web
```

Địa chỉ: http://localhost:8084. API mặc định: `http://localhost:5000/api`. Có thể sao chép `.env.example` thành `.env` để đặt `EXPO_PUBLIC_API_BASE_URL`; khởi động lại Expo khi thay đổi. Backend phải cho phép origin admin trong `Cors__Origins` (đã bổ sung `http://localhost:8084` vào cấu hình local và mẫu; khởi động lại backend để áp dụng).

## Các trang

| Route | Chức năng dự kiến |
| --- | --- |
| `/login` | Đăng nhập Admin/SuperAdmin |
| `/` | Tổng quan: chỉ số, biểu đồ, đơn hàng gần đây, sản phẩm bán chạy |
| `/stores` | Cửa hàng |
| `/stores/:storeId/products/:id` | Chi tiết sản phẩm của shop, chỉ xem |
| `/stores/:storeId/orders/:id` | Chi tiết đơn hàng của shop, chỉ xem |
| `/users` | Danh sách, thống kê, tìm kiếm và lọc người dùng |
| `/users/:id` | Hồ sơ, đơn hàng, cửa hàng, đánh giá, lịch sử; khóa/mở khóa có lý do |
| `/users/:id/orders/:orderId` | Chi tiết đơn đã mua, dùng chung form cửa hàng, chỉ xem |
| `/products` | Sản phẩm |
| `/orders` | Đơn hàng |
| `/reviews` | Đánh giá |
| `/support` | Hỗ trợ |
| `/vouchers` | Voucher |
| `/finance` | Tài chính |
| `/affiliate` | Affiliate |

Các route nằm trong `app/`; Tổng quan gọi `GET /api/admin/dashboard` với khoảng ngày theo giờ Việt Nam. Cần deploy backend mới để endpoint có trên Render. Sidebar hiển thị trên desktop; màn hình dưới 900px mở menu bằng nút ở header. Mục đang chọn được tô đỏ. Khi chưa có phiên hợp lệ, các route quản trị tự chuyển về `/login`.

Access token chỉ giữ trong bộ nhớ. Web sử dụng refresh cookie HttpOnly của backend; ghi nhớ đăng nhập chỉ lưu cờ lựa chọn, không lưu token hay mật khẩu. Không chọn ghi nhớ thì chỉ khôi phục trong tab hiện tại. Native giữ refresh token trong bộ nhớ, cần đăng nhập lại khi khởi động ứng dụng.

Token hết hạn sẽ tự refresh theo thời gian và khi quay lại ứng dụng/tab. Request nhận 401 chia sẻ một refresh rồi thử lại đúng một lần. Refresh thất bại hoặc request sau refresh tiếp tục bị 401 thì xóa phiên và về đăng nhập. Lỗi API thông thường như 403/500 không tự đăng xuất. Các API nghiệp vụ mới phải dùng `api` trong `src/services/api.ts` để áp dụng luồng này.

Khung dùng chung: `src/components/AdminShell.tsx`. Danh sách menu: `src/navigation/items.ts`. Màu sắc: `src/theme.ts`, đồng bộ với app người dùng.

## Kiểm tra

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

Nếu cổng 8084 đang được sử dụng: `npm run web -- --port 8085`.
