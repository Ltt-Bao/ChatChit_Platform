# CI/CD cho ChatChit

## Luồng hoạt động

1. PR vào `main` chạy GitHub Actions: cài dependencies, build frontend, kiểm tra cài đặt và cú pháp backend. Lint frontend vẫn chạy để hiển thị lỗi hiện có, nhưng chưa chặn merge.
2. Sau khi các checks bắt buộc đạt và PR được merge, Git integration của Vercel triển khai frontend. Render có thể chờ CI đạt rồi triển khai backend.
3. Push vào `main` chạy lại CI. Không cấu hình deploy hook trong Actions để tránh triển khai trùng với Git integration.

## Cấu hình một lần

### GitHub

- Workflow: `.github/workflows/ci.yml`. Sau lần chạy PR đầu tiên, trong Settings > Rules > Rulesets (hoặc Branch protection rules), yêu cầu PR và hai checks `CI / Frontend build` và `CI / Backend install and syntax` cho `main`. Chọn đúng tên checks GitHub hiển thị. Quyền quản trị repo có thể cần thiết.
- Chỉ bật quy tắc bắt buộc sau khi hai checks đạt trên PR. Lint hiện có 17 lỗi và 4 cảnh báo; sửa chúng trong mã nguồn rồi bỏ `continue-on-error: true` ở bước lint để nâng lint thành cổng bắt buộc.

### Vercel (frontend)

- Liên kết `Ltt-Bao/ChatChit_Platform`, Root Directory `frontend`, Production Branch `main`, Build Command `npm run build`, Output Directory `dist`, Node.js 22. `frontend/vercel.json` đã có rewrite về `index.html`.
- Kiểm tra `VITE_API_URL` và `VITE_SOCKET_URL` cho Production/Preview trong Environment Variables. Giá trị production đang có ở `frontend/.env.production`; Preview cần trỏ backend phù hợp. Không đặt bí mật vào biến `VITE_` vì chúng xuất hiện trong bundle trình duyệt.
- Giữ tự động triển khai qua Git. Vercel có thể build ngay khi commit lên production branch; quy tắc PR ở GitHub bảo vệ quá trình merge vào `main`.

### Render (backend)

- Liên kết cùng repo, Root Directory `backend`, Branch `main`, Build Command `npm ci`, Start Command `npm start`.
- Trong Settings > Auto-Deploy chọn `After CI Checks Pass`. Kiểm tra các biến môi trường theo mã nguồn (MongoDB, `CLIENT_URL`, JWT, Cloudinary, email nếu dùng) trên Render; không lưu bí mật vào Git.

## Giới hạn và việc cần làm

- `frontend/.npmrc` tạm dùng `legacy-peer-deps=true` vì `@emoji-mart/react@1.1.1` chỉ khai báo hỗ trợ React đến 18 trong khi dự án dùng React 19. Cần thay hoặc nâng cấp dependency tương thích rồi bỏ cấu hình này.
- Backend chưa có test tự động trong `backend/package.json`; hiện chỉ kiểm tra cài đặt và cú pháp. Thêm test API/nghiệp vụ rồi bổ sung `npm test`.
- Chưa xác minh các thiết lập trên dashboard Vercel/Render chỉ từ kết nối GitHub.
