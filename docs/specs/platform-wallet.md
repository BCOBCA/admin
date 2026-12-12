# Ví sàn admin

## Mục tiêu và phạm vi đã yêu cầu
- Một ví VND chung, một admin quản lý trực tiếp. Trang `/platform-wallet` và mục Ví sàn ngay sau Tài chính trong sidebar.
- Bố cục theo ảnh người dùng: header và tác vụ, ba số dư, thu nhập chờ ghi nhận, bốn tab, biểu đồ thu chi, chi tiết khoản giữ, ngân hàng nhận tiền, việc cần xử lý, giao dịch gần đây.
- Dùng màu admin `colors.primary` (#DF403B), nền #F3F3F7, card trắng, xanh lá cho thu, đỏ cho chi, vàng cho tạm giữ. Responsive, nội dung tiếng Việt.
- Backend thật: API, lưu ngân hàng, sổ giao dịch, nạp/rút có xác nhận, ngân sách voucher và tích hợp nguồn thu/chi tài chính hiện có. Không dùng số dư hoặc giao dịch minh họa trong sản phẩm.

## Quy tắc nghiệp vụ
1. Khả dụng = tiền thuộc sàn đã ghi nhận - tiền tạm giữ. Tổng số dư = khả dụng + tạm giữ; thu dự kiến tách riêng. Không cộng tiền giữ hộ seller/khách hoặc COD chưa về thành tiền của sàn.
2. Dùng các sự kiện kinh tế gốc hiện có cho phí sàn, điều chỉnh hoàn tiền, voucher, vận chuyển và affiliate do sàn chịu. Không ghi chi lần nữa khi người hưởng rút tiền đã được ghi nhận.
3. Nạp tiền tạo yêu cầu chờ xác nhận. Admin chỉ xác nhận sau khi nhận tiền, có mã tham chiếu/chứng từ; xác nhận lặp không cộng lần hai. Chưa tích hợp chuyển khoản tự động.
4. Rút tiền kiểm tra khả dụng và thông tin ngân hàng, giữ số tiền ngay khi tạo yêu cầu. Admin chuyển khoản ngoài hệ thống rồi xác nhận mã chuyển tiền để hoàn tất. Hủy trước khi chuyển giải phóng khoản giữ. Kết quả chưa rõ tiếp tục giữ.
5. Phát hành voucher sàn tính ngân sách từ giá trị giảm tối đa mỗi lượt × số lượng; UI tính trực tiếp, không thêm trường ước tính vào voucher. Sổ ngân sách lưu giao dịch giữ, liên kết voucher. Không đủ tiền thì không phát hành. Voucher phần trăm phải có mức giảm tối đa; số lượt phải hữu hạn.
6. Ngân sách voucher giữ cho lượt chưa dùng và đơn chưa quyết toán. Chi thực tế sử dụng khoản đã giữ; giải phóng chênh lệch, phần chưa dùng khi vô hiệu/hết hạn, giữ lại phần cho đơn còn xử lý. Sửa voucher phải kiểm tra chênh lệch ngân sách.
7. Giao dịch ghi nhận có nguồn, tham chiếu, thời gian, người thực hiện, biến động khả dụng/tạm giữ; không xóa hoặc sửa số dư trực tiếp. Tiền VND nguyên, số tiền dương, chống xử lý trùng và cạnh tranh giao dịch.
8. Số liệu lịch sử thiếu nguồn không được tự tạo số dư ngân hàng hoặc chứng từ. Thông báo rõ khoản cần đối soát.

## Stack và vị trí
- Admin: Expo 58, React Native/web, TypeScript, lucide-react-native, SVG hiện có. `src/features/platform-wallet.ts`, `src/components/platform-wallet/`, `src/screens/PlatformWalletScreen.tsx`, `app/platform-wallet.tsx`.
- Backend: .NET 10, EF Core/PostgreSQL, DTO và service BLL, controller có quyền Admin/SuperAdmin, DAL entities/configuration/migration. Tuân theo `ICommerceStore` và giao dịch serializable.
- Không thêm thư viện UI; sử dụng `colors`, DateRangePicker, StoreDialog và API client hiện có. Ví dụ: `<PlatformWalletScreen />`, `ApiResponse<T>.Ok(...)`.

## API dự kiến
- GET `/admin/platform-wallet`: số dư hiện tại, thu dự kiến, thu chi theo kỳ, chuỗi biểu đồ, khoản giữ, thông báo, ngân hàng.
- GET `/admin/platform-wallet/transactions`: lọc thời gian/loại/tìm kiếm, phân trang và chi tiết giao dịch.
- PUT `/admin/platform-wallet/bank`: lưu thông tin ngân hàng nhận tiền; không tự tuyên bố ngân hàng đã xác minh.
- POST `/admin/platform-wallet/requests`: yêu cầu nạp/rút, commandId để chống trùng.
- POST `/admin/platform-wallet/requests/{id}/confirm`: xác nhận tiền thực nhận/đã chuyển với tham chiếu.
- POST `/admin/platform-wallet/requests/{id}/cancel`: hủy yêu cầu còn chờ xử lý.
- Voucher tiếp tục dùng API hiện có, kiểm tra/giữ tiền cùng giao dịch phát hành.

## Kế hoạch thực hiện và tiêu chí kiểm tra
1. Sổ ví, model và API: chứng minh nạp xác nhận một lần; rút không vượt số dư; hủy hoàn giữ; truy cập sai quyền bị từ chối. Kiểm tra bằng xUnit + PostgreSQL cô lập.
2. Liên kết thu/chi và voucher: dùng nguồn sự kiện hiện có, giữ/giải phóng đúng, không tính hai lần, không đủ ngân sách không lưu voucher. Test các ca hủy, hết hạn, đơn chờ và hoàn tiền.
3. Trang admin: navigation đăng ký một lần, dữ liệu từ API, trạng thái loading/error/empty, tab/bộ lọc/chi tiết và form hoạt động. Kiểm tra Node tests và typecheck/lint.
4. Kiểm tra giao diện desktop và mobile qua browser; build admin và publish backend. Cập nhật handoff với kết quả thực tế và giới hạn.

## Lệnh kiểm tra
- Admin: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
- Backend: `../.tools/dotnet/dotnet.exe test BCOBCA.Tests --filter FullyQualifiedName~PlatformWallet`, publish API Release.

## Ranh giới
- Luôn: dữ liệu thật, phân quyền server, xác thực đầu vào, giao dịch nguyên tử, giữ tương thích tài chính đang có.
- Cần xác nhận riêng: áp migration lên production, tự chuyển tiền ngân hàng thật, deploy/push nếu chưa được yêu cầu.
- Không bao giờ: tắt kiểm tra bảo mật, commit secrets, truy cập tiền thật khi kiểm thử, sửa trực tiếp số dư để che chênh lệch.

## Quyết định đã được người dùng duyệt ngày 12/12/2026
- Nạp/rút giai đoạn này là giao dịch ngân hàng ngoài hệ thống, admin xác nhận thủ công bằng tham chiếu; không tự chuyển khoản.
- Bắt buộc số lượt hữu hạn và mức giảm tối đa xác định được cho voucher sàn mới, để giữ đủ ngân sách.
- Chỉ tạo migration và thử trên PostgreSQL cô lập; chưa áp dụng production.
