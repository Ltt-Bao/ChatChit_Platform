# CI/CD cho ChatChit

## Luồng hoạt động

1. Mở pull request vào `main`: GitHub Actions cài dependencies của `frontend` và `backend`, kiểm tra lint/build frontend và cú pháp JavaScript backend.
2. Khi kiểm tra đạt và PR được merge vào `main`, Vercel triển khai frontend từ Git integration. Render triển khai backend từ Git integration sau khi các CI checks đạt, nếu bật tùy chọn bên dưới.
3. Mỗi push vào `main` cũng chạy lại CI. GitHub Actions không gọi deploy hook, vì Vercel và Render đã theo dõi Git; tránh deploy hai lần.

## Cấu hình một lần

### GitHub

- Bật GitHub Actions trong repo. Workflow nằm ở `.github/workflows/ci.yml`.
- Trong Settings > Rules > Rulesets (hoặc Branch protection rules), áp dụng cho `main`: yêu cầu pull request trước khi merge và yêu cầu hai status checks `Frontend lint and build` và `Backend install and syntax` thành công. Tên checks hiển thị có thể gồm tiền tố `CI /`; chọn đúng mục hiện trong danh sách sau lần chạy đầu tiên.
- Chỉ bật quy tắc bắt buộc sau khi CI đã chạy và đạt trên một PR. Quyền quản trị repo có thể cần thiết để sửa rulesets.

### Vercel (frontend)

- Liên kết repo `Ltt-Bao/ChatChit_Platform`; đặt Root Directory là `frontend`, Production Branch là `main`.
- Dùng lệnh build `npm run build` và output directory `dist` (Vite); dùng Node.js 22 nếu cần chọn phiên bản. `frontend/vercel.json` đã có rewrite về `index.html` cho SPA.
- Kiểm tra biến môi trường `VITE_API_URL` và `VITE_SOCKET_URL` trong Project Settings > Environment Variables cho Production và Preview. Giá trị production đang có trong `frontend/.env.production`; giá trị Preview cần trỏ đúng backend mà bạn muốn thử nghiệm. Biến `VITE_` được đưa vào bundle phía trình duyệt, không đặt khóa bí mật tại đây.
- Giữ Git integration tự triển khai khi merge `main`; PR có thể tạo Preview deployment. Vercel có thể bắt đầu build ngay khi có commit, nên quy tắc PR ở GitHub là cổng kiểm tra trước khi code vào `main`.

### Render (backend)

- Liên kết cùng repo; Root Directory là `backend`, Branch là `main`, Build Command là `npm ci`, Start Command là `npm start`.
- Trong Settings > Auto-Deploy, chọn `After CI Checks Pass` để chỉ triển khai commit trên nhánh liên kết sau khi CI thành công.
- Đảm bảo các biến môi trường backend cần dùng (`MONGODB_URI`, `CLIENT_URL`, JWT, Cloudinary, email nếu bật) có trong Render Environment; không lưu giá trị bí mật trong repo. Xác nhận tên biến thực tế từ mã nguồn và cấu hình service trước khi điền.

## Giới hạn hiện tại

Backend chưa có lệnh test tự động trong `backend/package.json`, nên workflow chỉ xác nhận cài đặt dependencies và cú pháp. Cần bổ sung test nghiệp vụ/API rồi thêm `npm test` vào workflow khi có test thật. Chưa xác minh cấu hình Vercel/Render trên dashboard chỉ từ kết nối GitHub.
