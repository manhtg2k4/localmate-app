# LocalMate – Toàn bộ luồng kiểm thử và kịch bản demo

Tài liệu này gồm: cách bật hệ thống, tài khoản mẫu, danh sách mọi luồng của **Người dùng (Du khách)**, **Hướng dẫn viên** và **Quản trị viên**, kịch bản demo mẫu và những giới hạn cần biết.

**Kết quả kiểm thử tự động lần cuối:** 490 ca đạt trên 490 ca (ứng dụng mobile chạy trên web: 429/429, trang quản trị: 61/61), với giao diện tiếng Việt và tiền VNĐ. Đã chạy lặp lại nhiều lần đều ổn định, và chạy trên **cơ sở dữ liệu MongoDB thật**.

## Tổng quan: có bao nhiêu luồng

| Nhóm | Số luồng chức năng | Số ca kiểm thử tự động | Ghi chú |
|---|---|---|---|
| Người dùng (Du khách) | 19 | 16 luồng kiểm tự động đầy đủ, 1 luồng kiểm một phần | T-04 kiểm một phần; T-03 và T-19 chỉ quét thủ công (mở màn hình, không lỗi) |
| Hướng dẫn viên | 14 | 13 luồng kiểm tự động | G-04 (bảng điều khiển) chỉ quét thủ công |
| Quản trị viên (web) | 7 | 7 luồng, 61 ca | Chi tiết ở `PLAYWRIGHT_TEST_SCENARIOS.md` |
| Case biên và lỗi theo từng nhóm kịch bản | 14 nhóm × 5 case × 5 trường hợp | 350 trường hợp mobile + 25 trường hợp admin (xem mục "Case biên") |
| Nhiều người cùng lúc, bảo mật và mô hình giá | 10 tình huống | 14 ca | Gồm cả chống trùng lịch, chiết khấu 25%, mức rút tối thiểu, hai phiên dùng cùng lúc (5 ca, xem file 08) |
| **Tổng** | **40 luồng chức năng + 10 tình huống đồng thời** | **490 ca** | 429 ca mobile + 61 ca admin |

Số ca kiểm thử mobile theo từng file: đăng nhập và đăng ký 9, vòng đời booking nhiều người 11, đăng ký và duyệt guide 1, nút không bị che 2, bảo mật, đồng thời và mô hình giá 14, luồng phụ 14, hộp thoại và phiên đăng nhập 6, hai phiên song song (guide và du khách cùng lúc) 5, tài khoản mới của cả hai vai trò 10, ba bên song song (khách, guide, admin) 7, case biên 350 trường hợp (6 file, 14 nhóm × 5 case × 5 trường hợp).

Một "luồng" ở đây là một việc người dùng làm trọn vẹn từ đầu đến cuối (ví dụ: đặt tour, rút tiền). Một "ca kiểm thử" là một đoạn kiểm tra tự động, một luồng có thể được kiểm bằng một hoặc nhiều ca.

---

## 1. Bật hệ thống để demo

**Bước 0 – Cơ sở dữ liệu (làm một lần, giữ dữ liệu lâu dài).** Dự án dùng MongoDB thật chạy bằng Docker:

1. Mở ứng dụng **OrbStack** (hoặc Docker Desktop) và đợi nó chạy xong.
2. Chạy `npm run db:up` ở thư mục gốc. Lệnh này bật container `localmate_mongo` ở cổng 27017. Dữ liệu lưu trong ổ đĩa của container nên **tắt máy hay tắt backend vẫn còn**.
3. Lần đầu backend kết nối vào cơ sở dữ liệu trống, nó **tự nạp dữ liệu mẫu** (tài khoản, địa điểm, booking…). Lần sau dữ liệu có sẵn thì giữ nguyên, không nạp đè.

Mở 3 cửa sổ terminal, mỗi cửa sổ chạy một dịch vụ:

| Dịch vụ | Lệnh (chạy từ thư mục gốc dự án) | Địa chỉ |
|---|---|---|
| Backend | `npm run backend:dev` | http://localhost:8080 |
| Trang quản trị (Admin) | `npm run admin:dev` | http://localhost:5173 |
| Ứng dụng mobile bản web | `npm run mobile:web` | http://localhost:8082 |

Các lệnh cơ sở dữ liệu:

| Việc cần làm | Lệnh |
|---|---|
| Bật MongoDB | `npm run db:up` |
| Tắt MongoDB (dữ liệu vẫn giữ) | `npm run db:down` |
| **Đưa dữ liệu về trạng thái mẫu ban đầu** (xoá hết dữ liệu hiện có) | `npm run db:reset` |

- **Sau mỗi lần cập nhật mã nguồn, và trước buổi demo thật, hãy tắt cụm demo (Ctrl+C), chạy `npm run db:reset` rồi `npm run demo` lại** (dữ liệu mẫu và giá đã đổi sang VNĐ nên cơ sở dữ liệu cũ phải được nạp lại). Việc reset còn giúp để có dữ liệu sạch, vì lúc tập demo bạn sẽ tạo thêm booking, tin nhắn, yêu cầu rút tiền và làm ví guide thay đổi. Chạy xong khởi động lại backend.
- Nếu không bật Docker, backend vẫn chạy được bằng cơ sở dữ liệu tạm trong bộ nhớ (mất dữ liệu khi tắt), nên demo không bị chặn.
- Lần đầu mở bản web mobile, đợi khoảng 1 phút để hệ thống biên dịch.
- Nên mở app mobile ở khung hẹp (như điện thoại) hoặc bật chế độ giả lập điện thoại của trình duyệt (F12 → biểu tượng điện thoại).
- Muốn demo hai người cùng lúc (Du khách và Hướng dẫn viên), dùng **hai cửa sổ ẩn danh** hoặc hai trình duyệt khác nhau, vì phiên đăng nhập lưu chung trong một trình duyệt.
- Khi hội đồng hỏi về cơ sở dữ liệu: dự án dùng MongoDB với 12 collection (người dùng, hồ sơ guide, booking, thanh toán, ví, yêu cầu rút tiền, đánh giá, địa điểm, tin nhắn, yêu thích, lịch rảnh, thông báo), thiết kế chi tiết ở `DATABASE_DESIGN.md`. Có thể mở xem dữ liệu bằng lệnh `docker exec -it localmate_mongo mongosh localmate`.

---

## Ngôn ngữ, tiền tệ và giá

- **Ngôn ngữ:** toàn bộ ứng dụng mobile và trang quản trị hiển thị **tiếng Việt**. Ứng dụng mobile vẫn có nút chuyển **VI / EN** (ở màn đăng nhập và màn Tài khoản), mặc định là tiếng Việt. Nội dung dữ liệu mẫu (tiểu sử guide, mô tả địa điểm, đánh giá, tin nhắn…) và thông báo lỗi từ hệ thống cũng đã được dịch sang tiếng Việt.
- **Tiền tệ:** toàn bộ tiền là **Việt Nam đồng (₫)**, lưu bằng số nguyên, hiển thị dạng `1.250.000 ₫`. Mức rút tối thiểu của guide là **200.000 ₫**.
- **Chiết khấu nền tảng 25%:** khách trả đúng giá niêm yết của tour. Nền tảng giữ **25%** giá đó làm phí, hướng dẫn viên nhận **75%**. Ví dụ tour 4 giờ giá 75.000 ₫/giờ: khách trả 300.000 ₫, nền tảng giữ 75.000 ₫, guide nhận 225.000 ₫. Tỷ lệ đặt ở biến `PLATFORM_FEE_PERCENT` trong `.env` của backend.
- **Cách đặt giá mẫu:** lấy mốc **50.000 ₫/giờ** cho hướng dẫn viên mới, tour thông thường (xấp xỉ thu nhập bình quân ở Việt Nam, khoảng 8–10 triệu ₫/tháng). Từ mốc đó, giá cao hơn khi guide có nhiều kinh nghiệm, nhiều ngoại ngữ, đánh giá cao, hoặc tour có **nhiều dịch vụ / thiết bị đi kèm** (thuyền, xe đạp, đồ trekking, đồ lặn). Giá theo ngày (8 giờ) rẻ hơn khoảng 15% so với 8 giờ lẻ. Tôi không tìm được bảng giá công khai riêng cho hướng dẫn viên địa phương, nên đây là khung giá do tôi đặt theo mức thu nhập; bạn có thể chỉnh trong `localmate-backend/src/seed.js`.

| Hướng dẫn viên | Đặc điểm | Giá theo giờ | Giá theo ngày |
|---|---|---|---|
| Mốc cho guide mới | Tour thông thường | 50.000 ₫ | 340.000 ₫ |
| Phạm Hoàng Anh (Ninh Bình) | Có thuyền, xe đạp đi kèm | 60.000 ₫ | 410.000 ₫ |
| Lê Thị Thu Hương, Vũ Phương Thảo | Văn hoá, lịch sử, 2 ngoại ngữ | 65.000 ₫ | 440.000 ₫ |
| Nguyễn Văn Minh (Hà Nội) | 5 năm, 2 ngoại ngữ, ẩm thực và kiến trúc | 75.000 ₫ | 510.000 ₫ |
| Trần Hải Nam (Sài Gòn) | 6 năm, đánh giá 5.0 | 80.000 ₫ | 540.000 ₫ |
| Đặng Anh Tuấn (Sa Pa, Hà Giang) | Trekking có thiết bị và đảm bảo an toàn | 90.000 ₫ | 610.000 ₫ |

Ví dụ: tour 4 giờ của anh Minh có giá 300.000 ₫, nền tảng giữ 75.000 ₫, anh Minh nhận 225.000 ₫.

---|---|---|
| Thấp nhất (guide mới) | 180.000 ₫ | 1.100.000 ₫ |
| Phổ biến | 200.000 – 250.000 ₫ | 1.200.000 – 1.500.000 ₫ |
| Cao nhất (guide đánh giá 5 sao) | 300.000 ₫ | 1.800.000 ₫ |

---

## 2. Tài khoản mẫu

| Vai trò | Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| Quản trị viên | admin@localmate.com | admin123 | Vào trang quản trị |
| Du khách | tourist@test.com | password123 | John Smith |
| Du khách | sarah@test.com, kenji@test.com, linh@test.com | password123 | Để demo nhiều người đặt cùng lúc |
| Hướng dẫn viên | guide@test.com | password123 | Nguyễn Văn Minh, Hà Nội, ví có sẵn 1.200.000 ₫ |
| Hướng dẫn viên | huong@test.com, nam@test.com, anh@test.com | password123 | Đà Nẵng, Sài Gòn, Ninh Bình |
| HDV chờ duyệt | pending1@test.com, pending2@test.com | password123 | Để demo quản trị viên duyệt hồ sơ |

Màn hình đăng nhập có hai nút **đăng nhập nhanh** cho tài khoản Du khách và Hướng dẫn viên mẫu.

**Lưu ý dữ liệu mẫu:** hướng dẫn viên Nguyễn Văn Minh đã có sẵn một tour **đã xác nhận vào ngày mai, 09:00–13:00**. Khi demo đặt tour với anh Minh, hãy chọn **ngày khác** (hoặc chọn đúng ngày mai để cho thấy hệ thống báo trùng lịch, xem luồng T-12).

---

## 3. Luồng của Người dùng (Du khách)

Cột "Kiểm thử" cho biết luồng được kiểm tự động (file trong `localmate-mobile/e2e/`) hay chỉ quét thủ công.

| Mã | Luồng | Các bước | Kết quả mong đợi | Kiểm thử |
|---|---|---|---|---|
| T-01 | Đăng ký tài khoản Du khách | Mở màn đăng ký → nhập họ tên, email, mật khẩu (từ 8 ký tự), quốc tịch → chọn Tourist → Create Account | Vào thẳng trang chủ Du khách, tải lại trang vẫn còn đăng nhập | Tự động (01) |
| T-02 | Đăng nhập đúng và sai | Nhập email, mật khẩu → Đăng nhập. Thử sai mật khẩu | Đúng: vào trang chủ. Sai: hiện thông báo "Login Failed" và ở lại màn đăng nhập | Tự động (01, 07) |
| T-03 | Xem địa điểm | Trang chủ → Xem tất cả địa điểm → lọc theo loại → mở một địa điểm | Danh sách và chi tiết địa điểm hiện đủ, có nút xem hướng dẫn viên ở địa điểm đó | Quét thủ công, không lỗi |
| T-04 | Tìm hướng dẫn viên | Mở danh sách hướng dẫn viên → sắp xếp theo đánh giá, giá, số tour → mở chi tiết | Hiện giá theo giờ, ngôn ngữ, khu vực, đánh giá | Tự động một phần (02, 03) |
| T-05 | Yêu thích | Ở chi tiết guide hoặc địa điểm bấm biểu tượng tim → mở tab Yêu thích | Mục vừa thích hiện ở tab Yêu thích (Guides/Places), bấm lại để bỏ thích. Dữ liệu gắn với tài khoản | Tự động (06) |
| T-06 | Gợi ý địa điểm bằng AI | Mở Gợi ý AI → nhập sở thích (ví dụ "ẩm thực, phố cổ") hoặc bấm câu mẫu → Nhận gợi ý | Hiện danh sách địa điểm gợi ý | Tự động (06) |
| T-07 | Chatbot hỗ trợ | Mở Trợ lý AI → hỏi "Làm sao để đặt tour?" | Nhận câu trả lời | Tự động (06) |
| T-08 | Đặt tour | Chi tiết guide → Đặt hướng dẫn viên này → chọn loại (theo giờ hoặc cả ngày), chọn ngày, giờ (tối thiểu 2 giờ), ghi chú → Thanh toán · [số tiền] | Sang màn thanh toán, hiện giá tour (khách trả đúng giá niêm yết) và dòng "Phí nền tảng (25%, đã bao gồm)" | Tự động (02, 04) |
| T-09 | Thanh toán giữ tiền (escrow) | Màn thanh toán → Thanh toán [số tiền] & xác nhận tour | Hiện thông báo thanh toán thành công, chuyển về Chuyến đi. Tiền được giữ, chưa chuyển cho guide. Thanh toán lần hai bị từ chối | Tự động (02, 07) |
| T-10 | Thanh toán tiếp khi lỡ thoát | Vào Chuyến đi → mở booking đang chờ chưa trả tiền → Thanh toán ngay | Quay lại màn thanh toán để hoàn tất | Tự động (06) |
| T-11 | Huỷ booking | Mở booking đang chờ (đã trả tiền) hoặc đã xác nhận → Huỷ đặt chỗ → nhập lý do → Xác nhận huỷ | Booking thành "Đã huỷ". Hoàn tiền theo chính sách: hơn 24 giờ trước tour hoàn 100%, từ 12 đến 24 giờ hoàn 50%, dưới 12 giờ không hoàn | Tự động (06, 05) |
| T-12 | Đặt trùng giờ guide đã nhận | Đặt guide vào khung giờ guide đã có tour được xác nhận | Hiện thông báo "This guide is already booked for that time". Khung giờ khác, hoặc sát nhau (kết thúc 12:00, bắt đầu 12:00) vẫn đặt được | Tự động (05, 07) |
| T-13 | Nhắn tin với guide | Booking đã xác nhận → Nhắn tin với hướng dẫn viên → gõ tin nhắn → gửi | Guide nhận được **ngay lập tức** không cần tải lại. Chiều ngược lại cũng vậy. Tin gửi đi hiện ngay một lần, kể cả khi vừa đăng nhập xong | Tự động (02, 07, 08) |
| T-14 | Đánh giá sau tour | Booking đã hoàn thành → Viết đánh giá → chọn 5 sao, viết nhận xét → Gửi đánh giá | Đánh giá hiện trên hồ sơ guide. Đánh giá lần hai cho cùng booking bị từ chối | Tự động (02, 05) |
| T-15 | Lịch sử chuyến đi | Tab Chuyến đi → lọc Tất cả, Chờ, Đã xác nhận, Hoàn thành, Đã huỷ | Danh sách đúng theo trạng thái | Tự động (02) |
| T-16 | Đổi ngôn ngữ | Màn đăng nhập hoặc Hồ sơ → chọn VI hoặc EN | Chữ giao diện đổi theo | Tự động (06) |
| T-17 | Đăng xuất | Hồ sơ → Đăng xuất → xác nhận | Về màn đăng nhập, phiên bị xoá. Bấm Hủy thì vẫn ở lại | Tự động (07) |
| T-18 | Phân quyền màn hình | Dùng tài khoản Du khách mở đường dẫn của Hướng dẫn viên (ví dụ /wallet) | Không xem được, bị chuyển về màn của Du khách. Chưa đăng nhập thì bị chuyển về màn đăng nhập | Tự động (06, 07) |
| T-19 | Ghép nối nhanh (GPS Live) | Trang chủ → Tư vấn Tour Ngay / màn tìm guide gần bạn | Màn quét tìm guide chạy bình thường | Quét thủ công, không lỗi (chưa có test tương tác) |

---

### Cập nhật trực tiếp giữa Du khách và Hướng dẫn viên

Hai bên có thể mở app cùng lúc và thấy nhau ngay, không cần tải lại:

- Du khách đặt tour → danh sách booking của guide tự hiện yêu cầu mới.
- Admin duyệt hoặc từ chối hồ sơ guide → màn chờ duyệt của guide tự cập nhật (duyệt xong thì vào thẳng app Guide).
- Admin duyệt chi hoặc từ chối yêu cầu rút tiền → ví của guide tự cập nhật (từ chối thì tiền được hoàn lại ngay).
- Admin khoá một tài khoản → người đó **bị đăng xuất khỏi app ngay lập tức**.
- Guide nhận yêu cầu → màn booking của du khách tự đổi từ "Chờ xác nhận" sang "Đã xác nhận".
- Guide từ chối, du khách huỷ, hoặc guide hoàn thành → bên còn lại tự cập nhật (hoàn thành thì hiện nút "Viết đánh giá").
- Hai bên nhắn tin cùng lúc → cả hai thấy đủ tin nhắn, mỗi tin chỉ hiện một lần.

Kiểm tra bằng 5 ca ở file `08-two-sessions-live` (hai phiên riêng biệt, như một cửa sổ thường và một cửa sổ ẩn danh, chạy ngầm, không thao tác lên màn hình của bạn). Chạy riêng: `cd localmate-mobile && npx playwright test e2e/08-two-sessions-live.spec.ts`.

---

## 4. Luồng của Hướng dẫn viên

| Mã | Luồng | Các bước | Kết quả mong đợi | Kiểm thử |
|---|---|---|---|---|
| G-01 | Đăng ký làm hướng dẫn viên | Đăng ký, chọn **Hướng dẫn viên** | Chuyển sang màn "chờ duyệt" (chưa dùng được app) | Tự động (03) |
| G-02 | Nộp hồ sơ xét duyệt | Màn chờ duyệt → nhập giới thiệu, ngôn ngữ, khu vực, giá theo giờ, giá theo ngày, số năm kinh nghiệm → **tải ảnh giấy tờ** → Gửi hồ sơ xét duyệt | Hiện "Giấy tờ đã gửi", trạng thái chờ. Thiếu thông tin hoặc thiếu ảnh thì báo lỗi | Tự động (03) |
| G-03 | Được duyệt và vào app | Quản trị viên duyệt (xem A-02) → guide mở lại app | Vào thẳng app Hướng dẫn viên, Du khách tìm thấy guide này trong danh sách | Tự động (03) |
| G-04 | Bảng điều khiển | Tab đầu của app Guide | Hiện thu nhập, trạng thái sẵn sàng | Quét thủ công, không lỗi |
| G-05 | Xem yêu cầu đặt tour | Tab Booking | Danh sách booking của tôi, mở từng booking xem Du khách, ngày giờ, số tiền | Tự động (02) |
| G-06 | Chấp nhận yêu cầu | Mở booking đang chờ → Nhận yêu cầu | Trạng thái thành "Đã xác nhận". Nếu trùng giờ với tour đã nhận thì báo "You already have a confirmed tour at this time" | Tự động (02, 05) |
| G-07 | Từ chối yêu cầu | Mở booking đang chờ → Từ chối → nhập lý do → Xác nhận từ chối | Trạng thái thành "Bị từ chối", tiền hoàn lại cho Du khách | Tự động (02) |
| G-08 | Nhắn tin với Du khách | Booking đã xác nhận → Liên hệ du khách | Tin nhắn hai chiều hiện ngay | Tự động (02) |
| G-09 | Đánh dấu hoàn thành | Booking đã xác nhận → Đánh dấu hoàn thành | Trạng thái "Hoàn thành". Tiền của guide vào mục **tiền chờ** (giải phóng sau 48 giờ). Bấm nhiều lần chỉ cộng tiền một lần | Tự động (02, 05) |
| G-10 | Xem ví | Tab Ví | Hiện số dư khả dụng và tiền chờ | Tự động (02) |
| G-11 | Rút tiền | Ví → Rút tiền → nhập ngân hàng, số tài khoản, tên chủ tài khoản, số tiền (tối thiểu 200.000 ₫) → Gửi yêu cầu | Ô tên ngân hàng có **gợi ý các ngân hàng hiện nay** (Vietcombank, VietinBank, BIDV, Agribank, Techcombank, MB Bank, ACB, VPBank, TPBank, Sacombank…): lọc theo chữ gõ, tìm được cả bằng mã (VCB) hoặc tên cũ không dấu, chạm để chọn. Số dư giảm đúng số tiền rút. Rút quá số dư hoặc số âm bị từ chối. Bấm nhiều lần cùng lúc chỉ nhận một yêu cầu | Tự động (06, 05) |
| G-12 | Đặt lịch rảnh | Tab Lịch rảnh → chọn ngày → bấm các khung giờ muốn mở → Lưu lịch ngày này | Lịch được lưu vào hệ thống (đã kiểm tra dữ liệu lưu đúng; màn hình Du khách hiển thị lịch này chưa được kiểm) | Tự động (06) |
| G-13 | Sửa hồ sơ | Hồ sơ → chỉnh giá theo giờ, theo ngày, ngôn ngữ, giới thiệu → Lưu thay đổi | Giá mới được lưu và hiện cho Du khách | Tự động (06) |
| G-14 | Đăng xuất | Hồ sơ → Đăng xuất → xác nhận | Về màn đăng nhập, không mở lại được màn của guide | Tự động (07) |

---

### Kịch bản dùng tài khoản MỚI của cả hai vai trò (file `09-new-accounts-two-roles`)

Mỗi lần chạy tự tạo tài khoản mới (khách mới, hướng dẫn viên mới, thêm một khách thứ hai) nên không phụ thuộc dữ liệu mẫu. Ba phiên mở cùng lúc: khách mới, guide mới, admin (web). Sau khi đăng ký không ai tải lại trang; mỗi bên phải thấy hành động của bên kia ngay.

| Bước | Kịch bản | Kết quả mong đợi |
|---|---|---|
| 1 | Khách mới và guide mới **đăng ký cùng lúc** trên app; admin đăng nhập web | Khách vào thẳng trang chủ; guide sang màn chờ duyệt |
| 2 | Khách thử đặt guide chưa được duyệt; guide điền hồ sơ (giá 60.000 ₫/giờ, 410.000 ₫/ngày), tải ảnh giấy tờ và gửi | Đặt guide chưa duyệt bị từ chối; admin thấy hồ sơ trong hàng chờ |
| 3 | Admin bấm **Duyệt** | Màn chờ duyệt của guide **tự chuyển vào app Guide** (không tải lại); khách tìm thấy guide mới trong danh sách |
| 4 | Khách mới đặt tour 3 giờ và thanh toán; guide nhận yêu cầu | Guide thấy yêu cầu ngay khi khách đặt; giá 180.000 ₫, nền tảng giữ 45.000 ₫ (25%); khách thấy "Chờ xác nhận" rồi **tự đổi** sang "Đã xác nhận" |
| 5 | Khách thứ hai (tài khoản mới) đặt khung giờ trùng; rồi đặt khung giờ trống và thanh toán; guide từ chối kèm lý do | Khung giờ trùng bị chặn (báo trùng lịch); khung trống đặt được; bị từ chối thì khách thứ hai được **hoàn tiền** |
| 6 | Hai bên mở chat và nhắn **cùng lúc** | Cả hai thấy đủ tin, mỗi tin hiện đúng một lần, trạng thái "Trực tiếp" |
| 7 | Guide đánh dấu hoàn thành; khách đánh giá 5 sao | Khách thấy "Hoàn thành" ngay và nút viết đánh giá; ví guide có **tiền chờ 135.000 ₫** (75% của 180.000 ₫), số dư rút được vẫn 0 (giải phóng sau 48 giờ); đánh giá hiện trên hồ sơ guide |
| 8 | Guide mới mở Ví và bấm "Rút tiền" | Nút luôn hiện; chưa đủ số dư thì báo cần tối thiểu 200.000 ₫ |
| 9 | Khách mới đặt thêm một tour, thanh toán rồi **huỷ** | Guide thấy "Đã huỷ" ngay; khách được hoàn tiền |
| 10 | Admin xem booking và người dùng mới trên web; khoá rồi mở khoá tài khoản khách mới | Admin thấy tên khách mới ở danh sách booking và người dùng; tài khoản bị khoá không đăng nhập được, mở khoá thì đăng nhập lại được |

Chạy riêng kịch bản này: `cd localmate-mobile && npx playwright test e2e/09-new-accounts-two-roles.spec.ts` (khoảng 20 giây, chạy ngầm).

---

### Kịch bản BA BÊN song song (file `10-three-parties-parallel`)

Ba phiên mở cùng lúc và cùng thao tác: khách (Kenji), hướng dẫn viên (Thảo), quản trị viên (web). Không ai tải lại trang sau khi đăng nhập; mỗi bên thấy hành động của hai bên kia ngay.

| Bước | Kịch bản | Kết quả mong đợi |
|---|---|---|
| 1 | Cả ba đăng nhập cùng lúc | Khách và guide vào app, admin vào trang quản trị |
| 2 | **Cùng lúc:** khách đặt tour 3 giờ và thanh toán; guide gửi 2 yêu cầu rút tiền (chọn ngân hàng bằng gợi ý: gõ `vcb` rồi chọn Vietcombank, gõ `mb` rồi chọn MB Bank); admin duyệt hồ sơ một guide khác | Cả ba việc đều hoàn tất, không việc nào bị mất hay lẫn: booking 195.000 ₫ (phí sàn 48.750 ₫), tiền đang giữ; hai yêu cầu rút ở trạng thái chờ và số dư guide giảm đúng 550.000 ₫; hồ sơ guide kia biến khỏi hàng chờ |
| 3 | **Cùng lúc:** admin duyệt chi yêu cầu thứ nhất và từ chối yêu cầu thứ hai; guide đang mở màn Ví; khách đang xem booking chờ xác nhận | Ví của guide **tự cập nhật**: yêu cầu bị từ chối được hoàn 250.000 ₫, lịch sử hiện "Hoàn thành" và "Bị từ chối" |
| 4 | **Cùng lúc:** guide nhận yêu cầu; admin mở danh sách booking | Khách thấy "Đã xác nhận" ngay; admin tải lại thấy trạng thái mới |
| 5 | Khách và guide nhắn tin cùng lúc | Cả hai thấy đủ tin, mỗi tin một lần |
| 6 | Admin **khoá** tài khoản khách đang dùng app | Khách bị đăng xuất ngay (không cần thao tác); đăng nhập bằng tài khoản đó bị từ chối. Admin mở khoá thì khách đăng nhập lại được |
| 7 | Guide hoàn thành; khách đánh giá 5 sao | Khách thấy "Hoàn thành" ngay; tiền chờ của guide tăng đúng 75% giá tour; admin thấy số tour hoàn thành tăng thêm 1; số tiền khớp nhau ở cả ba bên |

Chạy riêng: `cd localmate-mobile && npx playwright test e2e/10-three-parties-parallel.spec.ts` (khoảng 20 giây, chạy ngầm).

---

### Case biên: mỗi nhóm 5 case, mỗi case 5 trường hợp

Ngoài đường đi đúng, mỗi nhóm kịch bản có **5 case** biên và case lỗi, và **mỗi case chạy 5 trường hợp** khác nhau, tức mỗi nhóm 25 trường hợp. Mỗi trường hợp là một ca kiểm thử riêng, đánh số `nhóm + số case + số trường hợp` (ví dụ `A1.3` là nhóm A, case 1, trường hợp thứ 3) nên khi lỗi sẽ chỉ ra đúng tình huống. Mỗi trường hợp dùng tài khoản và dữ liệu MỚI tự tạo, không phụ thuộc nhau. Trong `localmate-mobile/e2e/`: file `11` đến `16`; trang admin: file `09-edge-cases` trong `localmate-admin/e2e/`.

**Tổng: 14 nhóm × 5 case × 5 trường hợp = 350 trường hợp mobile, cộng 25 trường hợp admin.**

| Nhóm | 5 case (mỗi case 5 trường hợp) | File |
|---|---|---|
| A. Đăng ký, đăng nhập | A1 email thiếu/sai (không có trường, rỗng, dấu cách, thiếu @, tấn công NoSQL); A2 vai trò không hợp lệ (ADMIN, lạ, rỗng, viết thường, null); A3 đăng nhập sai không lộ thông tin (email lạ, sai mật khẩu, thiếu mật khẩu, thiếu email, đối tượng NoSQL); A4 email được chuẩn hoá (chữ hoa, dấu cách, lẫn lộn, rất dài, dấu +); A5 form đăng ký chặn dữ liệu sai (trống, chỉ tên, thiếu mật khẩu, 3 ký tự, 7 ký tự) | 11 |
| L. Bảo mật phiên | L1 token sai (sửa chữ ký, sửa nội dung, rác, thiếu Bearer, thuật toán none); L2 refresh token sai (rác, thiếu, rỗng, access token, mảng); L3 vòng đời refresh token (sau đăng xuất, đăng xuất hai lần, token rác, dùng một lần, nhiều thiết bị); L4 tài khoản bị khoá mất quyền ở 5 chức năng; L5 5 header bảo mật | 11 |
| C. Đặt tour | C1 guide thiếu/sai; C2 loại hoặc khung giờ sai; C3 tính giá (2 giờ, 3,5 giờ, 8 giờ, cả ngày, cả ngày bỏ qua giờ); C4 ngày đặt (hôm qua, 30 ngày trước, "abc", 30/2, hôm nay); C5 ai được đặt (guide, admin, chưa đăng nhập, bị khoá, du khách) | 12 |
| D. Thanh toán | D1 booking của người khác (5 đối tượng); D2 xác nhận khi chưa thanh toán (5 kiểu mã sai); D3 trạng thái booking (huỷ, bị từ chối, hoàn thành, checkout hai lần, đã trả); D4 số tiền khớp (5 kiểu booking); D5 trả lặp và song song, đổi giá sau khi trả | 12 |
| E. Huỷ và hoàn tiền | E1 huỷ chưa thanh toán (khách, guide, admin, người lạ, huỷ hai lần); E2 chính sách hoàn tiền (3, 5, 10, 28 ngày và trong ngày); E3 guide từ chối booking đã trả (có lý do, không lý do, cả ngày, 2 giờ, hôm nay); E4 booking đã kết thúc không thao tác tiếp được; E5 guide/admin huỷ thì khách luôn được hoàn 100% | 12 |
| F. Chat | F1 tin rỗng/sai kiểu (rỗng, thiếu, null, số, mảng); F2 chỉ khoảng trắng (5 kiểu); F3 giới hạn 2000 ký tự (1, 1000, 2000, 2001, 10.000); F4 nội dung đặc biệt (dấu, emoji, HTML, nháy, từ dài); F5 thứ tự và chia trang | 13 |
| G. Ví, rút tiền | G1 thiếu thông tin ngân hàng (5 kiểu); G2 số tiền sai (chữ, rỗng, null, 0, mảng); G3 giới hạn (199.999, 200.000, 250.000, số lẻ, vượt số dư); G4 admin xử lý chỉ một lần (5 tổ hợp); G5 trạng thái xử lý sai (5 giá trị) | 13 |
| H. Lịch rảnh | H1 lưu và đọc lại (ngày mai, 5, 20 ngày, ngày cuối tháng, ngày đầu tháng sau); H2 khung giờ sai kiểu; H3 ngày không hợp lệ (kể cả 30/2); H4 quyền (du khách, admin, chưa đăng nhập, bị khoá, xem); H5 lưu nhiều lần một ngày | 14 |
| I. Đánh giá | I1 điểm không hợp lệ (0, 6, -1, chữ, null); I2 ai không được đánh giá (5 đối tượng); I3 điểm trung bình (5 bộ điểm); I4 admin ẩn đánh giá thì tính lại (5 tình huống); I5 gửi lặp, song song, giới hạn 500 ký tự | 14 |
| J. Yêu thích | J1 thêm/bỏ đúng (5 kiểu); J2 dữ liệu sai (loại, thiếu, mã sai, không tồn tại); J3 tách biệt từng người; J4 địa điểm bị ẩn hoặc bật lại; J5 bấm dồn dập và song song | 14 |
| B. Hồ sơ guide | B1 thiếu/sai giấy tờ (không tệp, JSON, sai tên trường x2, 6 tệp); B2 tệp không phải ảnh (txt, pdf, exe, php, không đuôi); B3 từ chối hồ sơ (5 kiểu lý do); B4 nộp lại (5 tình huống, gồm giá âm và giá chữ); B5 quyền và dữ liệu duyệt sai | 15 |
| K. Quản trị | K1 địa điểm sai dữ liệu; K2 lọc và tìm người dùng; K3 số liệu tổng quan khớp danh sách (5 chỉ số); K4 lọc booking theo 5 trạng thái; K5 API admin chỉ cho admin (5 API) | 15 |
| N. Khám phá | N1 lọc theo thành phố (5 thành phố); N2 tìm theo tên (có dấu và ký tự đặc biệt); N3 lọc theo loại; N4 địa điểm gần bạn (5 tình huống); N5 danh sách guide (5 kiểu lọc và sắp xếp) | 15 |
| M. Giao diện nhập liệu | M1 form đặt tour (5 kiểu sai); M2 form rút tiền báo lỗi từng ô (5 tổ hợp); M3 số tiền rút sai (5 giá trị); M4 form đánh giá (5 kiểu); M5 form đăng nhập (5 kiểu, kể cả thẻ HTML độc hại) | 16 |
| Admin web | E1 bảng rỗng bằng tiếng Việt (5 trang/ô tìm); E2 ký tự đặc biệt khi tìm (5 chuỗi); E3 lọc booking theo 5 trạng thái; E4 file CSV (5 tiêu chí); E5 trang không còn "$" và chữ tiếng Anh (5 trang) | admin 09 |

**Lỗi thật phát hiện khi rà mã nguồn để viết các trường hợp này, đã sửa và có trường hợp bảo vệ** (tôi sửa trước rồi mới chạy test, nên không có bằng chứng test từng lỗi trước khi sửa):
- Đặt tour vào ngày quá khứ, hoặc ngày không có thật như 30/2 (tự đổi thành ngày khác), được chấp nhận; lịch rảnh cũng vậy.
- Giờ đặt tour để trống hoặc là chữ lọt qua kiểm tra "tối thiểu 2 giờ".
- Guide huỷ sát giờ thì khách vẫn bị mất tiền.
- Tin nhắn không giới hạn độ dài; tin nhắn kiểu số hoặc mảng làm máy chủ lỗi.
- Admin ẩn đánh giá nhưng điểm trung bình không tính lại.
- Địa điểm bị ẩn vẫn hiện trong yêu thích; yêu thích được cả địa điểm không tồn tại.
- Lịch rảnh ngày cuối tháng có thể không hiện (tuỳ múi giờ máy chủ).
- Gõ ký tự đặc biệt như `(`, `[`, `*` vào ô tìm kiếm có thể gây lỗi 500.
- Tải tệp sai loại hoặc quá nhiều tệp trả lỗi 500 thay vì 400.
- Đăng ký chấp nhận email sai định dạng; đăng nhập thiếu mật khẩu gây lỗi 500; dữ liệu dạng đối tượng (kiểu tấn công NoSQL) lọt vào truy vấn.
- Rút tiền: số tiền dạng mảng hoặc số lẻ được nhận; tên ngân hàng toàn dấu cách được nhận; đặt lại trạng thái "chờ duyệt" cho yêu cầu đã xử lý.
- Admin từ chối hồ sơ guide mà không nêu lý do làm hồ sơ kẹt trong hàng chờ; nộp hồ sơ với giá âm hoặc không phải số; sửa địa điểm sang loại không hợp lệ.

**Giới hạn tần suất API:** ở chế độ phát triển là 2.000 yêu cầu mỗi 15 phút. Bộ kiểm thử gửi hàng chục nghìn yêu cầu nên backend của kiểm thử đặt `RATE_LIMIT_MAX` rất cao; môi trường thật giữ 100 yêu cầu mỗi 15 phút.

---

## 5. Luồng của Quản trị viên (trang web)

Chi tiết từng ca kiểm thử của trang quản trị nằm trong file `PLAYWRIGHT_TEST_SCENARIOS.md` (36 ca, đều đạt). Tóm tắt:

| Mã | Luồng | Kết quả mong đợi | Kiểm thử |
|---|---|---|---|
| A-01 | Đăng nhập, bảo vệ trang, đăng xuất | Chưa đăng nhập vào trang bất kỳ đều bị chuyển về đăng nhập | Tự động (admin) |
| A-02 | Duyệt hoặc từ chối hồ sơ hướng dẫn viên | Hồ sơ biến khỏi hàng chờ, guide vào được app. Từ chối phải nhập lý do | Tự động (admin, mobile 03) |
| A-03 | Quản lý người dùng | Tìm, lọc theo vai trò, khoá và mở khoá. Người bị khoá không đăng nhập được. Không tự khoá chính mình | Tự động (admin) |
| A-04 | Xem toàn bộ booking | Danh sách, lọc theo trạng thái, xem chi tiết. Booking mới của mobile hiện ngay | Tự động (admin, mobile 02) |
| A-05 | Quản lý địa điểm | Thêm, sửa, xoá địa điểm, kiểm tra dữ liệu nhập | Tự động (admin) |
| A-06 | Báo cáo doanh thu và xuất CSV | Hiện số liệu, biểu đồ, xuất file | Tự động (admin) |
| A-07 | Duyệt hoặc từ chối yêu cầu rút tiền | Duyệt thì thành "Hoàn thành". Từ chối thì hoàn tiền về ví guide đúng một lần | Tự động (admin, mobile 06) |

---

## 6. Luồng nhiều người cùng lúc và bảo mật

Các luồng này đã được kiểm tự động với nhiều người dùng thao tác song song.

| Tình huống | Kết quả đúng |
|---|---|
| 2 Du khách đặt cùng guide, cùng khung giờ, cùng lúc | Cả hai tạo được yêu cầu (chưa xác nhận nên chưa chiếm lịch) |
| Guide chấp nhận một yêu cầu rồi chấp nhận yêu cầu trùng giờ còn lại | Yêu cầu thứ hai bị từ chối vì trùng lịch |
| Bấm xác nhận cùng một booking nhiều lần cùng lúc | Chỉ một lần thành công |
| Bấm hoàn thành cùng một booking nhiều lần | Tiền chờ chỉ cộng một lần |
| Rút toàn bộ số dư nhiều lần cùng lúc | Chỉ một yêu cầu được nhận, số dư không bị âm |
| Quản trị viên xử lý một yêu cầu rút tiền hai lần cùng lúc | Chỉ xử lý và hoàn tiền một lần |
| Bấm thanh toán nhiều lần cùng lúc | Chỉ một khoản thanh toán được giữ |
| Người lạ huỷ, xem hoặc nhắn tin vào booking của người khác | Bị từ chối (lỗi 403 hoặc 404) |
| Du khách vào trang quản trị | Bị từ chối (lỗi 403) |
| 60 yêu cầu đọc dữ liệu cùng lúc | Tất cả thành công |

---

## 7. Kịch bản demo mẫu (khoảng 10 phút)

Chuẩn bị: khởi động lại backend để có dữ liệu sạch, mở sẵn **3 cửa sổ**: Du khách (mobile), Hướng dẫn viên (mobile, cửa sổ ẩn danh), Quản trị viên (web).

1. **Quản trị duyệt guide mới (2 phút).** Cửa sổ Guide: đăng ký tài khoản mới chọn Hướng dẫn viên, nộp hồ sơ kèm ảnh giấy tờ (dùng bất kỳ ảnh nào). Cửa sổ Quản trị: đăng nhập, vào mục duyệt hướng dẫn viên, bấm Duyệt. Quay lại app guide, mở lại thì vào thẳng màn hình chính. (Cũng có thể dùng sẵn pending1@test.com để nhanh hơn.)
2. **Du khách đặt tour (2 phút).** Cửa sổ Du khách (tourist@test.com): xem địa điểm, bấm tim yêu thích, mở danh sách guide, chọn Nguyễn Văn Minh, đặt tour một ngày **không phải ngày mai**, thanh toán.
3. **Guide nhận tour, hai bên nhắn tin (2 phút).** Cửa sổ Guide (guide@test.com): vào Booking, mở yêu cầu mới, Nhận yêu cầu. Cả hai mở chat, nhắn qua lại để cho thấy tin nhắn đến ngay.
4. **Chống trùng lịch (1 phút).** Với Du khách khác (sarah@test.com), đặt cùng guide vào đúng ngày mai khung 09:00–13:00 để cho thấy thông báo trùng lịch.
5. **Hoàn thành và đánh giá (1 phút).** Guide bấm Đánh dấu hoàn thành, xem tiền chờ trong Ví. Du khách mở booking, Viết đánh giá, chấm 5 sao.
6. **Rút tiền (2 phút).** Guide vào Ví, rút tiền (tối thiểu 200.000 ₫, ví guide@test.com có sẵn 1.200.000 ₫). Cửa sổ Quản trị: vào Báo cáo, tab yêu cầu rút tiền, bấm Duyệt chi.
7. **Quản trị tổng quan (nếu còn thời gian).** Bảng điều khiển với số liệu, danh sách booking, báo cáo.

---

## 8. Giới hạn cần biết trước khi demo

- **Điện thoại thật:** tôi chỉ chạy thử trên bản web, chưa thử trên máy ảo hay điện thoại. Ứng dụng lấy địa chỉ backend từ địa chỉ máy tính đang chạy Expo (nếu mở bằng Expo Go trên cùng mạng Wi-Fi thì có thể tự kết nối), nhưng chưa kiểm chứng; nếu cần cố định địa chỉ thì đặt biến `EXPO_PUBLIC_API_URL` khi chạy mobile. Demo an toàn nhất là bản web mobile.
- **Thanh toán:** đang ở chế độ thử, không gọi Stripe thật (không có khoá thật). Tiền được "giữ" trong hệ thống nhưng không trừ thẻ nào.
- **Giải phóng tiền cho guide sau 48 giờ** do một tác vụ nền chạy theo giờ, không thể chờ trong buổi demo. Vì vậy demo rút tiền bằng số dư có sẵn của guide@test.com. Tiền vừa hoàn thành chỉ hiện ở mục "tiền chờ".
- **Trợ lý AI và gợi ý:** dịch vụ n8n không chạy trên máy nên hệ thống dùng phương án dự phòng nội bộ. Vẫn có câu trả lời và danh sách gợi ý, nội dung có thể đơn giản hơn khi có n8n.
- **Chưa kiểm tra:** thông báo đẩy, tải ảnh lên Cloudinary (ảnh được lưu tạm trên máy chủ), email.
- **Dữ liệu:** khi dùng MongoDB bằng Docker thì dữ liệu được giữ lại. Nếu quên bật Docker, backend dùng cơ sở dữ liệu tạm và dữ liệu sẽ mất khi tắt, hãy xem log backend có dòng "MongoDB connected successfully: host=127.0.0.1" để biết đang dùng cơ sở dữ liệu thật.

---

## 9. Cách chạy lại kiểm thử tự động

| Mục đích | Lệnh (từ thư mục gốc) |
|---|---|
| Chạy toàn bộ kiểm thử mobile (16 file, tự bật 3 dịch vụ) | `npm run test:mobile` |
| Xem báo cáo kiểm thử mobile | `npm run test:mobile:report` |
| Chạy kiểm thử trang quản trị | `npm run test:e2e` |

Danh sách file kiểm thử mobile trong `localmate-mobile/e2e/`:

| File | Nội dung |
|---|---|
| 01-auth | Đăng ký, đăng nhập, phân quyền cơ bản |
| 02-booking-lifecycle | Vòng đời booking với 4 người dùng đồng thời |
| 03-guide-onboarding | Đăng ký guide, nộp hồ sơ, quản trị duyệt |
| 04-layout-cta | Các nút chính không bị thanh tab che |
| 05-api-security-concurrency | Bảo mật, xử lý đồng thời, chống trùng lịch |
| 06-extra-flows | Yêu thích, AI, huỷ, thanh toán tiếp, lịch rảnh, rút tiền, hồ sơ |
| 07-dialogs-session | Hộp thoại, đăng xuất, thông báo lỗi, chat ngay sau khi đăng nhập |
| 08-two-sessions-live | Guide và du khách dùng cùng lúc ở hai phiên, thấy nhau theo thời gian thực |
| 09-new-accounts-two-roles | Khách mới + guide mới đăng ký, admin duyệt, rồi dùng cùng lúc (10 bước) |
| 10-three-parties-parallel | Khách, guide và admin cùng thao tác song song, thấy nhau trực tiếp (7 bước) |
| 11 đến 16 (`*-edge-*`) | 350 trường hợp biên và lỗi (14 nhóm × 5 case × 5 trường hợp) |

Khi chạy trên bản web, các hộp thoại của điện thoại (xác nhận đăng xuất, thanh toán thành công…) được mô phỏng bằng hộp thoại của trình duyệt. Trên điện thoại thật vẫn dùng hộp thoại gốc.

**Lưu ý khi chạy kiểm thử:**
- Kiểm thử dùng **cơ sở dữ liệu riêng** (`localmate_e2e` cho mobile, `localmate_e2e_admin` cho admin), tự nạp lại dữ liệu mẫu mỗi lần chạy, nên **không làm thay đổi dữ liệu demo**.
- Kiểm thử chạy trên **cổng riêng** (backend 18080, admin 15173, mobile 18082), nên có thể chạy khi cụm demo (8080, 5173, 8082) đang bật mà không ảnh hưởng nhau.
