import express from "express";
import { auth } from "../middleware/auth";
import { conn } from "../dbconnect";
import { flux, fluxDuration } from "@influxdata/influxdb-client";
import { query_influx_api } from "../influxconnect";

export const router = express.Router();

//ส่งเวลาที่ต้องการดูมาด้วย
router.get("/:device_id", auth, async (req, res) => {
    try {
        const user_id = (req as any).user.id;
        const device_id = req.params.device_id as string;

        //เช็คว่ามี device
        const sql = "select device_id from devices where device_id = ? and user_id = ?"
        const [result]: any = await conn.query(sql, [device_id, user_id]);
        if (result.length === 0) { 
            return res.status(404).json({ error: "ไม่พบ devices" });
        }
        //graph
        const field = req.query.field as string; //?field=temp&range=1h
        if (!field) { //ไม่ได้เลือกเซนเซอร์ที่จะอ่าน
            return res.status(400).json({ error: "ไม่ได้เลือกเซนเซอร์ที่จะอ่าน" });
        }

        const range = req.query.range as string;
        let every = "";                             //ลดจำนวนจุดบนกราฟ ยิ่งดูย้อนหลังนาน ข้อมูลยิ่งเยอะ
        //เอาประมาณ 300 จุด
        if (range === "1h") {                       //เว็บจะโหลดช้าและค้าง
            every = "10s";
        } else if (range === "24h") {
            every = "5m";
        } else if (range === "7d") {
            every = "30m";
        } else if (range === "30d") {
            every = "2h";        // ได้ 360 จุด
        } else {
            return res.status(400).json({ error: "range ต้องเป็น 1h, 24h, 7วัน, 30วัน" });
        }
        //influx_query = sql
        const influx_query = flux`from(bucket: ${process.env.INFLUX_BUCKET as string})
            |> range(start: ${fluxDuration("-" + range)})
            |> filter(fn: (r) => r._measurement == "sensor")
            |> filter(fn: (r) => r.device_id == ${device_id})
            |> filter(fn: (r) => r._field == ${field})
            |> aggregateWindow(every: ${fluxDuration(every)}, fn: last, createEmpty: false)`;

        const rows: any[] = await query_influx_api.collectRows(influx_query) //influx_query = sql
        res.status(200).json(rows.map((r) => ({ time: r._time, value: r._value })));

    } catch (error: any) {
        res.status(500).json({ status: "error", code: error.code, message: error.message });
    }

})
