import express from "express";
import { conn } from "../dbconnect";

export const router = express.Router();

router.get("/", (req, res) => {
  res.send("MQTT Nexus backend");
});

// เช็กว่าต่อ MySQL ได้
router.get("/health", async (req, res) => {
  try {
    const [rows]: any = await conn.query("SELECT COUNT(*) AS users FROM users");
    res.json({ status: "ok", database: "connected", users: rows[0].users });
  } catch (error: any) {
    res.status(500).json({ status: "error", code: error.code, message: error.message });
    
  }
});