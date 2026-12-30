
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3001);
const API_KEY = process.env.CARSOFT_API_KEY;
const UPSTREAM_BASE = "http://local.otobathanh.vn/api";

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://tongtien.vercel.app"
];

const corsOptions = {
  origin: function (origin, callback) {
    // Cho phép request không có Origin (health check, server-to-server)
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Origin không được phép: " + origin));
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Api-Key"],
  optionsSuccessStatus: 204
};

app.use(cors(corsOptions));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ success: true });
});

app.get("/api/xe/:bienSo/phieu-kho", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(500).json({
        message: "Server chưa cấu hình CARSOFT_API_KEY trong server/.env"
      });
    }

    const bienSo = String(req.params.bienSo || "")
      .replace(/[\s.-]/g, "")
      .toUpperCase();

    if (!bienSo) {
      return res.status(400).json({
        message: "Vui lòng nhập biển số xe."
      });
    }

    const upstream = await fetch(
      `${UPSTREAM_BASE}/xe/${encodeURIComponent(bienSo)}/phieu-kho`,
      {
        headers: {
          Accept: "application/json",
          "X-Api-Key": API_KEY
        },
        signal: AbortSignal.timeout(30000)
      }
    );

    const raw = await upstream.text();

    let data;

    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      data = {
        message: raw || "API trả về dữ liệu không hợp lệ."
      };
    }

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        message:
          data?.message ||
          data?.title ||
          `API gốc báo lỗi ${upstream.status}`,
        upstreamStatus: upstream.status
      });
    }

    return res.json(data);

  } catch (error) {
    console.error("LOOKUP PHIEU KHO ERROR:", error);

    return res.status(502).json({
      message:
        error.name === "TimeoutError"
          ? "API gốc phản hồi quá lâu."
          : "Không kết nối được API phiếu kho."
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server chạy tại port ${PORT}`);
});
