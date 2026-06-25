# ExamStudy — Demo nền tảng luyện thi trực tuyến

Đây là một **dự án demo** lấy cảm hứng từ mô hình các nền tảng luyện thi TSA/HSA/THPT
(không phải bản sao mã nguồn của bất kỳ website nào). Dự án dùng **Node.js + Express +
SQLite**, có lưu trữ dữ liệu thật trên đĩa (file `data.sqlite`), không phải dữ liệu giả.

## Tính năng

- Trang chủ giới thiệu, danh sách khóa học theo danh mục TSA / HSA / THPT
- Đăng ký / đăng nhập / đăng xuất (mật khẩu được hash bằng bcrypt)
- Phân quyền: học sinh (student), giáo viên (teacher), quản trị (admin)
- Đăng ký học (enroll) một khóa học
- Làm bài thi trắc nghiệm có đồng hồ đếm giờ, tự nộp bài khi hết giờ
- Chấm điểm tự động, lưu kết quả và từng câu trả lời vào database
- Xem lại chi tiết bài làm kèm giải thích đáp án
- Dashboard học sinh: khóa học đã đăng ký, lịch sử làm bài, điểm trung bình
- Dashboard giáo viên: danh sách khóa học giảng dạy, số học sinh
- Dashboard admin: thống kê tổng quan, danh sách người dùng

## Cách chạy trong VS Code

1. Mở thư mục này trong VS Code.
2. Mở Terminal (`Ctrl + ~`) và chạy:
   ```bash
   npm install
   npm start
   ```
3. Mở trình duyệt vào: `http://localhost:3000`

Lần đầu chạy, hệ thống sẽ tự tạo file `data.sqlite` và tự thêm dữ liệu mẫu (khóa học,
đề thi, câu hỏi, tài khoản demo).

## Tài khoản demo có sẵn

| Vai trò   | Email              | Mật khẩu     |
|-----------|---------------------|--------------|
| Học sinh  | student@demo.com    | student123   |
| Giáo viên | teacher@demo.com    | teacher123   |
| Admin     | admin@demo.com      | admin123     |

## Cấu trúc thư mục

```
examstudy/
├── server.js              # điểm khởi động chính
├── db/
│   ├── database.js        # khởi tạo schema + seed dữ liệu mẫu
│   └── (data.sqlite sẽ được tạo tự động ở đây khi chạy)
├── middleware/
│   └── auth.js            # kiểm tra đăng nhập / phân quyền
├── routes/
│   ├── auth.js            # đăng ký / đăng nhập / đăng xuất
│   ├── courses.js         # khóa học
│   ├── exams.js           # làm bài thi, nộp bài, kết quả
│   └── dashboard.js       # dashboard học sinh/giáo viên/admin
├── views/                 # template EJS (HTML)
└── public/css/style.css   # toàn bộ giao diện
```

## Muốn xóa dữ liệu và làm lại từ đầu?

Xóa 2 file sau rồi chạy lại `npm start`:
```
db/data.sqlite
db/sessions.sqlite
```

## Lưu ý quan trọng

Đây là bản demo phục vụ mục đích học tập/tham khảo cách xây dựng một nền tảng luyện
thi trực tuyến hoàn chỉnh (auth, database, làm bài thi, chấm điểm). Đây **không phải**
là bản sao nội dung, thiết kế hay mã nguồn của hethonglab.com hay bất kỳ nền tảng nào
khác — nội dung câu hỏi, khóa học trong demo này là mẫu tự tạo.
