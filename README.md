# BCOBCA Admin

Dự án admin dùng Expo Router và TypeScript, cùng nền tảng với frontend và seller.
Hiện có header và sidebar chuyển trang theo phong cách app người dùng. Nội dung từng trang vẫn trống, chưa kết nối API.

## Chạy dự án

```powershell
cd admin
npm install
npm run web
```

Địa chỉ: http://localhost:8084. Không cần file `.env`.

## Các trang

| Route | Chức năng dự kiến |
| --- | --- |
| `/` | Tổng quan |
| `/stores` | Cửa hàng |
| `/users` | Người dùng |
| `/products` | Sản phẩm |
| `/orders` | Đơn hàng |
| `/reviews` | Đánh giá |
| `/support` | Hỗ trợ |
| `/vouchers` | Voucher |
| `/finance` | Tài chính |
| `/affiliate` | Affiliate |

Mỗi route nằm trong `app/`, trả về `null`. Sidebar hiển thị trên desktop; màn hình dưới 900px mở menu bằng nút ở header. Mục đang chọn được tô đỏ. Có thể mở từng đường dẫn trực tiếp; chưa có đăng nhập.

Khung dùng chung: `src/components/AdminShell.tsx`. Danh sách menu: `src/navigation/items.ts`. Màu sắc: `src/theme.ts`, đồng bộ với app người dùng.

## Kiểm tra

```powershell
npm run typecheck
npm run lint
npm run build
```

Nếu cổng 8084 đang được sử dụng: `npm run web -- --port 8085`.
