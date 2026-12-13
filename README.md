# FC Club Manager — Hệ thống Quản lý Đội bóng & Quỹ CLB

Ứng dụng web xây dựng bằng **ReactJS + Bootstrap 5 + Chart.js**, sử dụng **Google Sheet** làm cơ sở dữ liệu (thông qua Google Apps Script Web App) và hỗ trợ sẵn **Local Demo Mode** (lưu trên `localStorage`) để dùng ngay lập tức.

## Tính năng chính

1. **Trang chủ (Dashboard)**
   - **Tổng hợp thông tin tháng**: Số trận, số tiền đóng mỗi cầu thủ, tổng dự thu, tổng thực thu, số tiền còn thiếu, số cầu thủ active, số cầu thủ đã đóng / chưa đóng.
   - **Thêm Quỹ tháng mới**: Tự động tính **Tổng số tiền dự thu** `= (tiền sân + tiền nước × số cầu thủ active) × số trận` và **Tổng thu thực tế** (không thể nhập trực tiếp), cho phép chỉnh sửa **Số tiền đóng / cầu thủ**.
   - **Cập nhật chi tiêu**: Hiển thị thông tin quỹ tháng (read-only) và danh sách ô nhập khoản chi theo từng trận/tuần của tháng đó.
   - **Bảng danh sách cầu thủ**: Sort mặc định theo cầu thủ đang active, lọc theo từng cột (Tên, Type, Tháng vào đội, Active, Đóng quỹ), sửa trực tiếp **Active** và **Đóng quỹ** bằng checkbox, nút **Edit** sửa nhanh Tên, Số tiền đóng, Type và điểm danh.
   - **Thêm cầu thủ**: Popup nhập Tên, Type (`Thành Viên` / `Ngoại Binh`), Tháng vào đội.
   - **Biểu đồ Chart.js**: Tỷ lệ đóng quỹ tháng & thống kê điểm danh theo trận.

2. **Trang Quản lý thu chi quỹ**
   - Hiển thị thông tin cơ bản của tháng đang chọn + nút **Thêm Quỹ tháng mới**.
   - Biểu đồ **Chart.js** so sánh Dự thu, Thực thu, Tổng chi và Số dư qua các tháng.
   - Bảng thống kê thu chi theo tháng với nút **Edit** (sửa thông tin quỹ tháng) và **Thêm tiền chi** (cập nhật chi tiêu theo trận/tuần).

## Cài đặt & Chạy ứng dụng

```bash
npm install
npm run dev
```

## Kết nối Database Google Sheet

1. Tạo một Google Sheet mới.
2. Vào **Tiện ích mở rộng (Extensions) → Apps Script**.
3. Dán toàn bộ nội dung file `google-apps-script/Code.gs` vào và lưu lại.
4. Chọn **Triển khai (Deploy) → Tùy chọn triển khai mới → Ứng dụng web**:
   - **Thực thi dưới dạng**: Tôi (Me)
   - **Người có quyền truy cập**: Bất kỳ ai (Anyone)
5. Sao chép URL Web App và dán vào nút **Kết nối Google Sheet** trên thanh điều hướng của ứng dụng web.
