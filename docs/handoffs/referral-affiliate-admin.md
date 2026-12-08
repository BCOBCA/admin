# Referral và Affiliate Admin

Chính sách hiện hành: **Top tháng đúng 1 voucher/người; mỗi rank năm chỉ 1 người, mỗi người 1 hạng, xét lượt hợp lệ từ cao xuống và phải đủ ngưỡng tối thiểu**. Hạng không đủ điều kiện để trống; người được xếp hạng nhận bộ nhiều voucher, không yêu cầu đăng ký. Quy tắc này thay thế mô tả cũ về số người đạt hạng bên dưới.

## Thay đổi

- Menu tách `/referrals`, `/affiliate`, `/affiliate-sponsorships`; tất cả dùng route được bảo vệ hiện có.
- `ReferralProgramsScreen`: chọn/tạo tháng, cấu hình nháp 5 hạng + Top, điều kiện đơn/ngân sách/giới hạn tham gia, công bố/chốt có xác nhận, kết quả, grant/retry, review lượt giới thiệu có lý do. Phạm vi toàn bộ lượt cho phép xem pending/held chưa có kỳ qualification.
- `ReferralConfigurationForm`: voucher sàn từ API thật; quantity/expiry/min count riêng; kiểm tra Top overlap và mốc hạng. Kỳ công bố chỉ đọc.
- `AffiliateManagementScreen`: sản phẩm, quyền Affiliate toàn shop, orders/commission; search/store/category/status/rate/sponsorship filters, suspension/restore có lý do và revision.
- `AffiliateSponsorshipsScreen` + form: chương trình nháp/lịch/kích hoạt/tạm dừng, tối đa 10%, scope picker thật có tìm kiếm/phân trang, ngân sách cam kết/quyết toán/còn lại/giải phóng. Ngày nhập theo giờ Việt Nam và được kiểm tra ngày lịch thực tế.
- Không sửa các file shipping/complaints/finance đang dirty từ trước; chỉ bổ sung test script mới vào `package.json`, giữ phần script có sẵn.

## Contracts

- Referral theo `backend/BCOBCA.BLL/DTOs/ReferralDtos.cs`; reward request không tự xác định giá trị voucher, backend hydrate template. Result có RankReward/TopReward; grant có DisplayName và ExpiresAt nullable.
- Affiliate theo `AffiliateManagementDtos.cs`. Trạng thái sản phẩm ACTIVE/DISABLED/SUSPENDED. Sponsor derived SCHEDULED/EXHAUSTED/ENDED chỉ hiển thị/lọc; form ghi lại stored state DRAFT/ACTIVE/PAUSED.
- `ProgramUi.useProgramResource` bỏ response cũ khi path/revision đổi. Mutation dùng API/session hiện có, không fake data.

## Verification

- `npm test`: suite Admin hiện tại và 6 domain tests mới đều qua.
- `npm run typecheck`, `npm run lint`: qua ở các lần kiểm tra liên quan.
- Expo export web đã bundle và ghi `dist` đầy đủ. CLI không tự thoát sau export trong môi trường này; process do agent chạy được dừng sau thông báo `Exported: dist` (không coi là clean exit).
- Parent đã kiểm tra browser có session SuperAdmin thật trên DB QA riêng: referral draft/config thật ở1440/320, Affiliate product/summary/pickers trả200 sau sửa SQL backend; mở sponsor form bằng bàn phím, chặn11% và đóng bằng Escape. Không công bố thưởng/ngân sách live. Chưa tự động hóa đầy đủ mọi thao tác protected ở mọi breakpoint; backend PostgreSQL tests kiểm tra ownership/validation/data.

## Vận hành

Không chạy migration live, không tự công bố chương trình, không điền tiền thưởng mẫu. Ngân sách/voucher nhập thật qua Admin; các thay đổi ảnh hưởng lịch sử thực hiện theo review/audit của backend.

## Chính sách Top tháng / hạng năm (thay thế cấu hình thưởng kép hàng tháng)

- User chốt hạng theo năm dương lịch, reset 01/01; phần thưởng chỉ voucher. `periodType`: `MONTHLY_TOP`, `ANNUAL_RANK`, `LEGACY_MONTHLY`. Trường `month` giữ key YYYY-MM cho tháng, YYYY cho năm để khớp contract backend.
- Admin có 3 tab loại kỳ; API danh sách lọc `periodType` trước phân trang. Tạo gửi `{month,periodType}`; chỉ cho tạo kỳ mới monthly/annual. Lịch sử legacy đọc được và không sửa cấu hình qua UI.
- Monthly: ranks=[], maximumParticipants=0; chỉ editor voucher Top1–50, khoảng không chồng lấn. Cho lưu nháp chưa phủ đủ; chặn công bố thiếu vị trí1–50. Điều kiện đơn lấy từ chương trình hạng năm đã công bố cùng năm; không nhập cap tháng.
- Annual: đúng5hạng, topRewards=[]; editor mốc/rank/voucher/cap/ngân sách. Ghi rõ lượt chỉ tính trong năm, chỉ trao thưởng khi tổng kết cuối năm.
- Header, stats, bảng kết quả, modal tạo và xác nhận công bố/chốt dùng loại kỳ phù hợp. Loại grant mới `MONTHLY_TOP`/`ANNUAL_RANK`, vẫn hiển thị loại RANK/LEADERBOARD cũ. Không chuyển đổi dữ liệu hay tính lại phần thưởng lịch sử trong Admin.
- Kiểm thử: 5 test domain referral qua; toàn bộ `npm test` Admin qua sau thay đổi; TypeScript và lint các file thay đổi qua. Chưa chạy browser cho chính sách mới theo phân công root.

## Bộ voucher theo đặc tả mới

- Hai loại kỳ mới có `maximumParticipants=0`. Annual bắt đầu từ mốc dương, có đúng5hạng và mỗi hạng có `rewards[]`; `.reward=null`. Tất cả số mốc, lượng/mệnh giá voucher và hạn dùng mặc định nhận từ backend; frontend không seed tiền, mốc hoặc bộ quà.
- `ReferralRankBundleEditor` thêm/xóa nhiều loại voucher, quantity/expiry từng loại; mốc lượt ở cấp rank và được đồng bộ vào mọi dòng voucher. Preview tổng số voucher, tổng giá trị và điều kiện từng loại. Không cấp bộ khi vừa lên hạng; chốt cuối năm lấy hạng cao nhất.
- Monthly nhómTop1–50, quantity luôn1, mốc tối thiểu và expiry lấy cấu hình thực tế; nhóm phải phủ đủ50 trước công bố. Có preview các nhóm và tổng ngân sách tối đa. Annual budget chỉ dự toán, không phải giới hạn người nhận.
- `GET /admin/referral-reward-templates` trả array thật gồm private templates và voucher sàn đủ điều kiện; dùng `value` backend đã hydrate để không nhầm phần trăm với tiền.
- `ReferralRewardTemplateManager`: tạo `POST /admin/referral-reward-templates`, sửa private template bằng `PUT /{id}` kèm expectedUpdatedAt; chỉnh mệnh giá/percentcap/minOrder/memberLevel và phạm vi ALL/PRODUCT/CATEGORY, giữ phạm vi kết hợp cũ khi chưa chủ động đổi. Nguồn voucher công khai chỉ đọc tại đây. Cập nhật template không thay quyền lợi snapshot đã công bố; refresh template không làm mất các thay đổi bộ quà chưa lưu.
- `ReferralProgramOverview` đọc totalReferrals/qualifiedReferrals/pendingReferrals/uniqueReferrers/rankCounts cùng issued/used/unused/revoked/expired values và forecast thực tế. Không hiển thị admission cap; không dùng số liệu giả. Grant đọc totalValue/rewards/issuedAt, giữ backward compatibility với grant đơn legacy.
- Verification mới: 7 domain tests referral và2 template tests qua; toàn bộ `npm test` Admin qua; direct TypeScript và ESLint các file thay đổi qua. Không chạy backend build hoặc browser trong slice này theo phân công root.
# Affiliate product management simplification (2026-12-07)

- AffiliateManagementScreen requests only active eligible products (`status=ACTIVE`), with name/SKU, shop and category filters and twenty-item paging.
- Removed summary metrics and shop-permission/order/commission tabs and their API requests from this screen. Rows retain product identity, selling price, total collaborator commission and product suspension with reason/revision checks.
- The primary action opens the existing SponsorshipForm directly to create a program. The standalone sponsorship management screen, route `/affiliate-sponsorships` and menu entry were removed at the user's request.
- No backend or settlement behavior changes. Existing unrelated referral UI changes are preserved.

## Sponsorship dialogs (2026-12-07)

- The standalone sponsorship page/route/menu remain removed. AffiliateManagementScreen now offers creation and read-only history dialogs.
- SponsorshipDialog supplies a bounded responsive shell with a fixed header/footer. SponsorshipForm uses local natural-height fields instead of ProgramField's vertical flex-basis, removing large gaps; preserves request validation, target selection, confirmation and revision mapping, and prevents concurrent saves.
- SponsorshipHistoryDialog uses the existing authenticated GET sponsorship listing with search/status filters and twenty-item paging. Records display program schedule in Vietnam time, scope, rate, status and real budget figures; expanded details are read-only. This is program history, not an audit of edits.
- Tests: full admin suite, TypeScript and changed-file ESLint passed. Browser preview verified create/confirm/mock save, search, status/empty states, two history pages and expanded details. At 390 CSS pixels both dialogs fit without horizontal overflow; inputs are 40px tall and action footer/errors stay visible. Preview data/writes are isolated in `.local` and not application code.
- Start/end inputs now have right-side calendar icons. SponsorshipDateTimeField opens a month calendar with hour/minute selection, applies the existing Vietnam-local `YYYY-MM-DD HH:mm` value, and leaves the input unchanged on cancel. End selection initially follows the start month when empty. Calendar tests cover Monday-first weeks and leap years; browser selection of 08/12/2026 at 15:30 filled only the end field, with no overflow at 390 CSS pixels.
