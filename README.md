# Web tra cứu phiếu kho

Dự án độc lập gồm frontend React/Vite và backend Express. API Key chỉ được lưu ở backend.

## Cài đặt
Cần Node.js LTS. Tại thư mục gốc chạy:

```bash
npm run install:all
```

## Cấu hình API Key
Sao chép `server/.env.example` thành `server/.env`, rồi điền API Key mới:

```env
PORT=3001
CARSOFT_API_KEY=API_KEY_MOI_CUA_BAN
```

Không đặt key trong frontend hoặc biến `VITE_*`; không commit file `.env`.

## Chạy
Tại thư mục gốc:

```bash
npm run dev
```

Mở http://localhost:5173. Backend chạy http://localhost:3001.

Frontend gọi `/api/xe/:bienSo/phieu-kho`; backend chuẩn hóa biển số và gọi API gốc `http://local.otobathanh.vn/api/xe/:bienSo/phieu-kho` kèm header `X-Api-Key`.

Khi triển khai hosting, cần deploy cả frontend và backend. Máy chủ backend phải truy cập được `local.otobathanh.vn`; cấu hình reverse proxy để route `/api` chuyển đến backend.
