# Danh Sách Luồng Chức Năng & Kiểm Thử E2E (`localmate-admin`)

## Thông tin đầu vào
- **Thư mục dự án:** `/Users/nguyennhuhue/Downloads/localmate-app/localmate-admin` (tích hợp cùng Backend API tại `/Users/nguyennhuhue/Downloads/localmate-app/localmate-backend`)
- **Cách chạy app:**
  - Backend: `PORT=18080 NODE_ENV=development node server.js` (trong `localmate-backend`, tự chạy `MongoMemoryServer` & seed dữ liệu mẫu khi chưa có MongoDB; mặc định user dùng `npm start` ở `http://localhost:8080`)
  - Admin Web: `VITE_API_URL=http://localhost:18080/api/v1 npx vite --port 15173` (mặc định `npm run dev` ở `http://localhost:5173`)
- **Tài khoản test (từ `localmate-backend/src/seed.js`):**
  - Admin: `admin@localmate.com` / `admin123`
  - Tourist (kiểm tra phân quyền): `tourist@test.com` / `password123`
  - Guide (kiểm tra phân quyền): `guide@test.com` / `password123`
- **Tài liệu chức năng:** `README.md`, `PLAYWRIGHT_TEST_SCENARIOS.md`
- **Báo cáo HTML Playwright:** `/Users/nguyennhuhue/Downloads/localmate-app/localmate-admin/playwright-report/index.html`

---

## Bảng tổng hợp luồng người dùng

| Mã luồng | Phân hệ | Tên luồng | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-AUTH-01` | Auth & Session | Hiển thị màn hình đăng nhập đầy đủ & đúng CSS | Mở `/login`, kiểm tra tiêu đề, ô Email, Mật khẩu, nút Đăng nhập, khối Tài khoản mẫu nhanh | Hiển thị đầy đủ form tiếng Việt, đúng border `dashed`, không console error | pass |
| `TC-AUTH-02` | Auth & Session | Validation khi bỏ trống và sai định dạng Email/Mật khẩu | 1) Nhấn Đăng nhập khi rỗng; 2) Nhập email sai định dạng `"not-an-email"` | Báo lỗi bắt buộc và lỗi đúng định dạng email rõ ràng | pass |
| `TC-AUTH-03` | Auth & Session | Đăng nhập sai mật khẩu (401) | Nhập `admin@localmate.com` + mật khẩu sai -> nhấn Đăng nhập | Backend trả 401, hiển thị thông báo lỗi tiếng Việt, giữ ở `/login` | pass |
| `TC-AUTH-04` | Auth & Session | Từ chối tài khoản không phải ADMIN (Tourist/Guide) | Đăng nhập bằng `tourist@test.com` / `password123` | Từ chối truy cập, thông báo yêu cầu tài khoản Quản trị viên, không lưu token | pass |
| `TC-AUTH-05` | Auth & Session | Điền nhanh & đăng nhập thành công Admin -> vào Dashboard | Bấm `Tự động điền` -> kiểm tra điền sẵn `admin@localmate.com` + mật khẩu -> bấm `Đăng nhập hệ thống` | Lưu `accessToken` + `user` vào `localStorage`, điều hướng về `/` | pass |
| `TC-AUTH-06` | Auth & Session | Bảo vệ route khi chưa đăng nhập hoặc localStorage lỗi/sai role | Truy cập `/bookings` khi chưa login; truy cập `/users` với JSON `user` hỏng | Chặn truy cập, dọn dữ liệu lỗi, điều hướng về `/login` không crash | pass |
| `TC-AUTH-07` | Auth & Session | Tên Admin hiển thị trên Header, Cài đặt hệ thống & Đăng xuất | Kiểm tra tên Admin hiển thị trên header, mở `Cài đặt hệ thống`, sau đó bấm `Đăng xuất` | Tên Admin hiển thị trên header, modal cài đặt mở được, đăng xuất xóa `localStorage` về `/login` | pass |
| `TC-DASH-01` | Dashboard | Hiển thị 5 KPI Cards đúng số liệu từ Backend | Vào `/`, kiểm tra 5 thẻ KPI: Tổng người dùng, HDV đang hoạt động, Tổng số tour đặt, Doanh thu hoa hồng sàn, Hồ sơ chờ duyệt | Số liệu khớp API `/admin/dashboard`, responsive không ép 20% trên màn nhỏ, không cảnh báo deprecated | pass |
| `TC-DASH-02` | Dashboard | Biểu đồ Doanh thu & Số lượng đặt tour dùng dữ liệu thật từ `/admin/reports` | Kiểm tra AreaChart & BarChart trên `/` khớp dữ liệu API `/admin/reports` | Render mượt bằng Recharts với dữ liệu từ API (không dùng data tĩnh) | pass |
| `TC-DASH-03` | Dashboard | Bảng Hoạt động đặt tour gần đây & Modal chi tiết + Xem tất cả tour | Kiểm tra cột bảng, bấm `Chi tiết` mở Modal, kiểm tra trạng thái tiếng Việt + tiền `.toFixed(2)`, bấm `Xem tất cả tour` | Hiển thị đúng dữ liệu thật từ DB, modal đóng mở sạch, chuyển sang `/bookings` | pass |
| `TC-DASH-04` | Dashboard & Layout | Thu gọn / Mở rộng Sidebar & Global Search trên Header | Bấm toggle collapse sidebar; nhập `"John Smith"` vào ô tìm kiếm Header và nhấn Enter | Sidebar thu gọn/mở rộng mượt; ô tìm kiếm header điều hướng sang `/users` và lọc kết quả | pass |
| `TC-GUIDE-01` | Duyệt HDV | Hiển thị danh sách hồ sơ HDV chờ duyệt | Vào `/guides`, kiểm tra 2 HDV mẫu (`Hoàng Quốc Bảo`, `Nguyễn Mai Chi`), kinh nghiệm, giá, ngôn ngữ | Bảng hiển thị đầy đủ dữ liệu thật từ `/admin/guides/pending` | pass |
| `TC-GUIDE-02` | Duyệt HDV | Tìm kiếm ứng viên chờ duyệt theo tên hoặc email | Nhập `"Hoàng Quốc Bảo"` vào ô tìm kiếm -> kiểm tra lọc -> xóa tìm kiếm | Chỉ hiện đúng ứng viên khớp, xóa đi hiện lại đầy đủ | pass |
| `TC-GUIDE-03` | Duyệt HDV | Xem chi tiết hồ sơ & Tab Ảnh giấy tờ xác minh thật | Bấm `Xem hồ sơ` của ứng viên -> kiểm tra Tab Tổng quan & Tab Giấy tờ xác minh | Hiển thị bio, khu vực, ảnh CCCD (`idCardImages`) & chứng chỉ (`certificates`) thật | pass |
| `TC-GUIDE-04` | Duyệt HDV | Phê duyệt hồ sơ HDV & cập nhật badge Sidebar | Bấm `Duyệt` ứng viên `Hoàng Quốc Bảo` | Thông báo thành công, ứng viên biến mất khỏi danh sách chờ, badge Sidebar giảm về `1` tức thì | pass |
| `TC-GUIDE-05` | Duyệt HDV | Từ chối hồ sơ HDV (validation rỗng & nhập lý do) | Bấm `Từ chối` `Nguyễn Mai Chi`, thử xác nhận rỗng -> cảnh báo; nhập lý do -> `Xác nhận từ chối` | Chặn nếu thiếu lý do; gửi API `approve: false` thành công | pass |
| `TC-USER-01` | Người dùng | Hiển thị danh sách người dùng & bảo vệ Admin đang đăng nhập | Vào `/users`, kiểm tra danh sách, tìm `admin@localmate.com`, kiểm tra nút `Khóa` | Hiển thị đúng danh sách thật, nút `Khóa` bị disabled với tài khoản ADMIN đang đăng nhập | pass |
| `TC-USER-02` | Người dùng | Lọc người dùng theo vai trò (Role Filter) từ trang 2 trở lên | Chuyển sang trang 2, chọn lọc `Quản trị viên` / `Khách du lịch` | Tự reset về trang 1, bảng hiển thị đúng vai trò đã chọn | pass |
| `TC-USER-03` | Người dùng | Tìm kiếm người dùng theo tên/email & reset trang về 1 | Chuyển trang 2, nhập `"John Smith"` -> chỉ thấy `tourist@test.com` | Tự reset trang 1, lọc đúng qua API `/admin/users` | pass |
| `TC-USER-04` | Người dùng | Khóa & Mở khóa tài khoản người dùng (Persist qua reload) | Tìm `sarah@test.com` -> `Khóa` -> reload kiểm tra `ĐÃ KHÓA` -> bấm `Mở khóa` | Cập nhật DB thật, reload vẫn giữ trạng thái, mở khóa trả về `HOẠT ĐỘNG` | pass |
| `TC-BOOK-01` | Đặt tour | Hiển thị danh sách đặt tour đầy đủ cột, phí sàn & phân trang | Vào `/bookings`, kiểm tra 16 đơn mẫu từ DB, kiểm tra các cột & phí sàn | Hiển thị đúng mã đơn, du khách, HDV, điểm đến, tổng tiền, phí sàn, trạng thái | pass |
| `TC-BOOK-02` | Đặt tour | Lọc đơn đặt tour theo trạng thái (kể cả Đang diễn ra) | Chọn lọc `Đã xác nhận`, kiểm tra option `Đang diễn ra`, chọn `Chờ duyệt` | Danh sách lọc chính xác theo trạng thái | pass |
| `TC-BOOK-03` | Đặt tour | Mở Modal chi tiết đơn đặt tour với trạng thái tiếng Việt | Bấm `Chi tiết` ở đơn đầu tiên -> kiểm tra thông tin & nhãn trạng thái -> đóng Modal | Modal hiện đầy đủ thông tin, trạng thái tiếng Việt chuẩn | pass |
| `TC-LOC-01` | Địa điểm | Hiển thị danh mục địa điểm du lịch từ Backend | Vào `/locations`, kiểm tra tổng số & các địa điểm mẫu (`Hồ Hoàn Kiếm`, `Phố Cổ Hà Nội`) | Hiển thị đầy đủ dữ liệu từ `/locations?limit=100` | pass |
| `TC-LOC-02` | Địa điểm | Tìm kiếm địa điểm theo tên hoặc thành phố & xóa bộ lọc | Gõ `"Fansipan"` -> chỉ còn Đỉnh Fansipan -> xóa tìm kiếm | Lọc đúng tức thì trên client, xóa khôi phục đủ danh sách | pass |
| `TC-LOC-03` | Địa điểm | Tạo địa điểm mới: kiểm tra validation (rỗng/khoảng trắng) & lưu vào DB | Thử Lưu rỗng/space -> điền đủ Tên, TP, Địa chỉ cụ thể, Danh mục, Giá -> Lưu | Validate đúng, `POST /admin/locations` tạo mới thành công, hiển thị trong bảng | pass |
| `TC-LOC-04` | Địa điểm | Chỉnh sửa địa điểm vừa tạo & kiểm tra lưu bền vững | Bấm `Sửa` địa điểm test, cập nhật mô tả -> Lưu -> reload trang kiểm tra | Modal bind sẵn dữ liệu cũ, `PUT /admin/locations/:id` lưu thành công sau reload | pass |
| `TC-LOC-05` | Địa điểm | Xóa (vô hiệu hóa) địa điểm kèm Popconfirm | Bấm nút xóa địa điểm test -> xác nhận `Xóa` trong Popconfirm | `DELETE /admin/locations/:id` thành công, địa điểm biến mất khỏi danh sách active | pass |
| `TC-REP-01` | Báo cáo & Rút tiền | Hiển thị KPI tài chính, biểu đồ & bảng chi tiết tháng | Vào `/reports`, kiểm tra 4 KPI card, nhãn hoa hồng thống nhất, 2 biểu đồ & bảng tháng không lẫn Anh-Việt | Dữ liệu khớp API `/admin/reports`, định dạng tháng chuẩn tiếng Việt (`Tháng 1`...) | pass |
| `TC-REP-02` | Báo cáo & Rút tiền | Xuất file CSV có UTF-8 BOM | Bấm `Xuất file CSV` -> bắt sự kiện download -> kiểm tra byte BOM & nội dung | Tải file `bao-cao-tai-chinh-localmate.csv` có UTF-8 BOM (`EF BB BF`) + header & dữ liệu | pass |
| `TC-REP-03` | Báo cáo & Rút tiền | Chuyển tab Yêu cầu rút tiền & kiểm tra danh sách thật | Bấm tab `Yêu cầu rút tiền của HDV` -> kiểm tra yêu cầu mẫu (`Nguyễn Văn Minh`, `Lê Thị Thu Hương`...) | Hiển thị đúng ngân hàng, số tài khoản, chủ tài khoản, trạng thái | pass |
| `TC-REP-04` | Báo cáo & Rút tiền | Phê duyệt yêu cầu rút tiền (`Duyệt chi`) | Bấm `Duyệt chi` ở dòng `Nguyễn Văn Minh` -> Popconfirm `Duyệt` | API cập nhật `completed`, trạng thái chuyển `HOÀN THÀNH` | pass |
| `TC-REP-05` | Báo cáo & Rút tiền | Từ chối rút tiền kèm validation rỗng & hoàn tiền ví | Bấm `Từ chối` ở dòng `Lê Thị Thu Hương` -> thử submit rỗng -> nhập lý do -> Xác nhận | Chặn lý do rỗng; gửi API `rejected`, chuyển tag `TỪ CHỐI` & hoàn số dư ví HDV | pass |
| `TC-API-01` | Backend API | Kiểm tra Login Admin, từ chối sai mật khẩu & phân quyền `401/403` | Gọi `POST /auth/login`, kiểm tra thiếu token (401) & Tourist gọi `/admin/dashboard` (403) | Admin 200 có token; sai pass 401; thiếu token 401; Tourist gọi Admin trả 403 | pass |
| `TC-API-02` | Backend API | Kiểm tra bảo vệ & dữ liệu `/locations`, `/guides`, `/admin/bookings` | Gọi `/locations` không token (401); gọi `/locations`, `/guides`, `/admin/bookings` với JWT | Trả 401 khi thiếu token và 200 đúng mảng dữ liệu khi đã xác thực | pass |
| `TC-API-03` | Backend API | Kiểm tra API Gợi ý AI (`/ai/recommend`) có xác thực JWT | Gọi không token (401), thiếu preferences (400), hợp lệ có JWT Tourist (200) | Bảo vệ auth & validation đúng, trả về `recommendations` hợp lệ (fallback khi chưa có Anthropic key) | pass |
