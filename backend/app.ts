import express from "express";
import cors from "cors";
import { router as index } from "./controller/index";
import { router as user } from "./controller/user";
import { router as device } from "./controller/device";
import { router as sensor } from "./controller/sensor";

export const app = express();

/*const allowedOrigins = [
  "http://127.0.0.1:5500",
  "http://localhost:3000",
  "http://localhost:4200",
  "https://frontend-eight-mu-10.vercel.app",
];*/

const allowedOrigins = [

  "http://localhost:3000",
  "http://localhost:4200",
];

app.use(
  cors({
    origin: function (origin, callback) {
      // เช็กหากว่าไม่มี origin (ยิงผ่าน Postman หรือเบื้องหลัง) หรือโดเมนตรงกับ whitelist
      if (!origin || allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// แปลงข้อมูลแบบข้อความทั่วไป (Text Body)
app.use(express.text());

// แปลงข้อมูลรูปแบบ JSON (JSON Body)
app.use(express.json());

// route
app.use("/", index);
app.use("/api/user", user);
app.use("/api/device", device);
app.use("/api/sensor", sensor);

//app.use("/upload", upload);
//app.use("/uploads", express.static("uploads"));

// ===== ตัวจัดการ error (ต้องอยู่ท้ายสุดเสมอ) =====
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: err.code || "ERROR", message: err.message });
});

export default app;
