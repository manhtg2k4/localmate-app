// The backend answers in English. Error messages that reach the user (Alerts) are translated here,
// once, in services/api.ts, so every screen shows Vietnamese when the app language is Vietnamese.
import { CURRENCY_SYMBOL } from '../../lib/currency';

const API_MESSAGES_VI: Record<string, string> = {
  'Access denied': 'Bạn không có quyền truy cập.',
  'Already reviewed this booking': 'Bạn đã đánh giá chuyến đi này rồi.',
  'Amount must be a positive number': 'Số tiền phải là số dương.',
  'Booking not found or no longer payable': 'Không tìm thấy đặt chỗ hoặc đặt chỗ không còn thanh toán được.',
  'Booking not found': 'Không tìm thấy đặt chỗ.',
  'Can only review completed bookings': 'Chỉ đánh giá được chuyến đi đã hoàn thành.',
  'Cannot block your own admin account': 'Không thể khoá chính tài khoản quản trị của bạn.',
  'Cannot cancel this booking': 'Không thể huỷ đặt chỗ này.',
  'Email already exists': 'Email này đã được đăng ký.',
  'Email, full name and password are required': 'Vui lòng nhập email, họ tên và mật khẩu.',
  'Guide not approved': 'Hướng dẫn viên này chưa được duyệt.',
  'Guide not found': 'Không tìm thấy hướng dẫn viên.',
  'Guide profile not found': 'Không tìm thấy hồ sơ hướng dẫn viên.',
  'Insufficient balance': 'Số dư không đủ.',
  'Invalid ID format': 'Mã không hợp lệ.',
  'Invalid date': 'Ngày không hợp lệ.',
  'Invalid email or password': 'Email hoặc mật khẩu không đúng.',
  'Invalid refresh token': 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
  'Location not found': 'Không tìm thấy địa điểm.',
  'Message is empty': 'Tin nhắn đang trống.',
  'Message is required': 'Vui lòng nhập tin nhắn.',
  'Minimum booking is 2 hours': 'Thời gian đặt tối thiểu là 2 giờ.',
  'No file uploaded': 'Chưa có tệp nào được tải lên.',
  'No token provided': 'Vui lòng đăng nhập để tiếp tục.',
  'Only image files allowed': 'Chỉ chấp nhận tệp hình ảnh.',
  'Password must be at least 8 characters': 'Mật khẩu phải có ít nhất 8 ký tự.',
  'Payment has not been completed': 'Thanh toán chưa hoàn tất.',
  'Payment not found for this booking': 'Không tìm thấy thanh toán của đặt chỗ này.',
  'Please upload at least one identity document': 'Vui lòng tải lên ít nhất một giấy tờ tuỳ thân.',
  'Please use Google login': 'Vui lòng đăng nhập bằng Google.',
  'Preferences required': 'Vui lòng nhập sở thích của bạn.',
  'Refresh token required': 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại.',
  'Role must be TOURIST or GUIDE': 'Vai trò phải là Du khách hoặc Hướng dẫn viên.',
  'Route not found': 'Không tìm thấy đường dẫn yêu cầu.',
  'This booking has already been paid': 'Đặt chỗ này đã được thanh toán.',
  'This guide is already booked for that time. Please choose another slot.':
    'Hướng dẫn viên đã có lịch vào khung giờ này. Vui lòng chọn khung giờ khác.',
  'Token invalid or expired': 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
  'Too many requests': 'Bạn thao tác quá nhanh, vui lòng thử lại sau.',
  'User not found or blocked': 'Tài khoản không tồn tại hoặc đã bị khoá.',
  'User not found': 'Không tìm thấy người dùng.',
  'Validation error': 'Dữ liệu nhập chưa hợp lệ.',
  'Wallet not found': 'Không tìm thấy ví.',
  'Withdrawal request not found': 'Không tìm thấy yêu cầu rút tiền.',
  'You already have a confirmed tour at this time.': 'Bạn đã có tour được xác nhận vào khung giờ này.',
  'You are not allowed to cancel this booking': 'Bạn không có quyền huỷ đặt chỗ này.',
  'You are not allowed to view this booking': 'Bạn không có quyền xem đặt chỗ này.',
  'You are not part of this booking': 'Bạn không thuộc đặt chỗ này.',
  'lat and lng required': 'Thiếu toạ độ vị trí.',
  'slots must be an array': 'Danh sách khung giờ không hợp lệ.',
  'Booking date cannot be in the past': 'Ngày đặt tour không được ở trong quá khứ.',
  'Message is too long (max 2000 characters)': 'Tin nhắn quá dài (tối đa 2000 ký tự).',
  'Review not found': 'Không tìm thấy đánh giá.',
  'Invalid email address': 'Địa chỉ email không hợp lệ.',
  'Email and password are required': 'Vui lòng nhập email và mật khẩu.',
  'Bank details are required': 'Vui lòng nhập đủ thông tin ngân hàng.',
  'Invalid withdrawal status': 'Trạng thái yêu cầu rút tiền không hợp lệ.',
  'Not found': 'Không tìm thấy.',
  'approve must be true or false': 'Yêu cầu không hợp lệ.',
  'A reason is required to reject an application': 'Vui lòng nhập lý do từ chối hồ sơ.',
  'Rates and years of experience must be numbers of zero or more': 'Giá và số năm kinh nghiệm phải là số từ 0 trở lên.',
  'File is too large (max 5 MB)': 'Tệp quá lớn (tối đa 5 MB).',
  'Too many files or unexpected file field': 'Quá nhiều tệp hoặc trường tệp không đúng.',
  'Internal server error': 'Hệ thống đang gặp sự cố, vui lòng thử lại sau.',
};

const formatDong = (n: string) => `${n.replace(/\B(?=(\d{3})+(?!\d))/g, '.')} ${CURRENCY_SYMBOL}`;

/** Translates a backend message into Vietnamese; unknown messages are returned unchanged. */
export function translateApiMessage(message: string, language: string): string {
  if (language !== 'vi') return message;
  if (API_MESSAGES_VI[message]) return API_MESSAGES_VI[message];

  const minWithdraw = message.match(/^Minimum withdrawal amount is (\d+) VND$/);
  if (minWithdraw) return `Số tiền rút tối thiểu là ${formatDong(minWithdraw[1])}.`;

  const already = message.match(/^Withdrawal is already (\w+)$/);
  if (already) return 'Yêu cầu rút tiền này đã được xử lý.';

  const exists = message.match(/^(\w+) already exists$/);
  if (exists) return 'Thông tin này đã tồn tại.';

  return message;
}
