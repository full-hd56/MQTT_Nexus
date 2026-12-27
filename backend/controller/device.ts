import { auth } from "../middleware/auth";
import express from "express";
import { conn } from "../dbconnect";
import crypto from "crypto";
import { mqtt_mosqutto_dynsec, mqtt_client } from "../mqttconnect";
import { error } from "console";
//import { error } from "console";

export const router = express.Router();

//ดูอุปกรณ์ทั้งหมดของตัวเอง   ไม่ใช่ทั้งระบบ
router.get("/", auth, async (req, res) => {
    try {
        const user_id = (req as any).user.id;
        const sql = "SELECT id, device_id, device_token, name, token_status, created_at, online_status, last_seen FROM devices WHERE user_id = ?"; //ไม่ส่ง user_id ไปให้ผู้ใช้
        const [result]: any = await conn.query(sql, [user_id]);
        res.status(200).json(result)   //ไม่ใช่ result[0] เพราะผู้ใช้อาจมีหลายอุปกรณ์
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ status: "error", code: error.code, message: error.message });
    }
});

router.post("/", auth, async (req, res) => {
    try {
        // รับ name จาก req.body ไม่มี → 400
        const name = req.body.name;  //ชื่ออุปกรณ์ที่ผู้ใช้พิมพ์มา เช่น โรงเรือน 1
        if (!name) {
            return res.status(400).json({ error: "กรุณาตั้งชื่ออุปกรณ์" });
        }
        // สุ่ม code, device_id, device_token, device_key
        const code = crypto.randomBytes(4).toString("hex");
        const device_id = "d_" + code;
        const device_token = "dt_" + code;                              //token -username
        const device_key = crypto.randomBytes(12).toString("hex");      //key   -password

        /********* mosqutto */
        // await dynsec({ command: "createClient", .... }) คำสัง mosqutto
        await mqtt_mosqutto_dynsec({
            command: "createClient",
            username: device_token,     // device_token
            password: device_key,     // device_key
            roles: [{ rolename: "device" }],
        });
        /********* mosqutto */

        // INSERT ลง devices (user_id จาก (req as any).user.id)
        const user_id = (req as any).user.id;
        const sql = "INSERT INTO devices (user_id, device_id, device_token, name) VALUES (?,?,?,?)";
        await conn.query(sql, [user_id, device_id, device_token, name]);

        // 201 + device_id, device_token, device_key, name
        //res.status(201).json({device_id: device_id, device_token: device_token, device_key: device_key, name: name});
        // ชื่อ กับ ตัวเปรเหมือนกันเขียนย่อได้
        res.status(201).json({ device_id, device_token, device_key, name });

    } catch (error: any) {
        // console.error + 500
        console.error(error);
        res.status(500).json({ status: "error", code: error.code, message: error.message });
    }
});

//ระงับ , เปิดใช้งานอุปกรณ์
router.patch("/:device_id/status", auth, async (req, res) => {
    try {
        const device_id = req.params.device_id;
        const token_status = req.body.token_status    //body: {"token_status":"disabled"} , {"token_status":"active"}
        if (token_status !== "active" && token_status !== "disabled") {
            return res.status(400).json({ error: "not activate or disabled, ไม่สามารถใช้คำสั่งนี้ได้" });
        }
        //เช็กว่าอุปกรณ์เป็นของคนนี้;
        const user_id = (req as any).user.id;
        const sql = "SELECT device_token FROM devices WHERE device_id = ? AND user_id = ?";
        const [result]: any = await conn.query(sql, [device_id, user_id]);
        if (result.length === 0) {
            return res.status(404).json({ error: "ไม่พบอุปกรณ์ดังกล่าว" });
        }
        const device_token = result[0].device_token;

        //mark_01
        let command = "";
        if (token_status === "disabled") {          //สั่ง mosquitto
            command = "disableClient";
        } else {
            command = "enableClient";   //activate
        }

        /********* mosqutto command */
        await mqtt_mosqutto_dynsec({ command: command, username: device_token });
        /********* */

        const sql_update = "UPDATE devices SET token_status = ? WHERE device_id = ?";
        await conn.query(sql_update, [token_status, device_id]);

        // ระงับแล้ว broker ไม่ส่ง LWT ต้องตั้ง offline เอง
        if (token_status === "disabled") {
            mqtt_client.publish(`nexus/${device_id}/status`, "offline", { retain: true });
        }
        res.status(200).json({ device_id, token_status });

    } catch (error: any) {
        console.error(error);
        res.status(500).json({ status: "error", code: error.code, message: error.message });
    }
});

//ลบ device
router.delete("/:device_id", auth, async (req, res) => {
    try {
        const device_id = req.params.device_id;
        const user_id = (req as any).user.id;
        const sql1 = "SELECT device_token from devices WHERE device_id = ? AND user_id = ?";         //เช็คว่ามี
        const [result]: any = await conn.query(sql1, [device_id, user_id]);
        if (result.length === 0) {
            return res.status(404).json({ error: "ไม่พบอุปกรณ์" });
        }
        //dynsec deleteClient ใช้ device_token
        //ใน mosqutto ไม่มี device_id
        /********* mosqutto command */
        await mqtt_mosqutto_dynsec({ command: "deleteClient", username: result[0].device_token });

        const sql2 = "delete from devices where device_id = ?";
        await conn.query(sql2, [device_id]);

        /*
        broker ยังจำข้อความ retain ของ topic นั้นไว้ตลอด 
        (nexus/d_xxxx/status = online) ถึงจะลบอุปกรณ์ไปแล้ว 
        ใครก็ตามที่ subscribe nexus/+/status จะได้รับ online 
        ของอุปกรณ์ที่ไม่มีอยู่แล้วทุกครั้ง ข้อความค้างแบบนี้สะสมไปเรื่อยๆ
        ลบข้อความ retain ทิ้ง โดย publish ข้อความว่าง แบบ retain
        */
        /*
        ลบข้อความ retain ทิ้ง โดย publish ข้อความว่าง แบบ retain
        ตามกฎของ MQTT: retain + ข้อความว่าง = ลบค่าที่จำไว้ของ topic นี้ broker จะไม่ส่งอะไรให้คนที่ subscribe ใหม่อีก
        ไม่มีคำสั่ง "delete" แยก ข้อความ retain ถูกลบได้แค่วิธีเดียว คือส่งข้อความว่างไปทับ broker เห็นแล้วจะลบทิ้ง ไม่เก็บค่าว่างไว้
        */
        //mark_02
        mqtt_client.publish(`nexus/${device_id}/status`, "", { retain: true });
        res.status(200).json({ device_id, deleted: true, message: "ลบอุปกรณ์แล้ว" });
    }
    catch (error: any) {
        console.error(error);
        res.status(500).json({ status: "error", code: error.code, message: error.message });
    }
});

//แก้ชื่ออุปกรณ์

router.put("/:device_id/name", auth, async (req, res) => {
    try {
        const device_id = req.params.device_id; //url
        const name = req.body.name;                   //มากับ json body
        if (!name) { //body ไม่ส่งname มา หรือ  !name = name === ""
            //ส่งbodyว่างมาจะ update ชื่อเป็น NULL ซึ่งตารางตั้ง NOT NULLไว้จะได้500
            return res.status(400).json({ error: "ไม่ได้ตั้งชื่ออุปกรณ์" });
        }
        const user_id = (req as any).user.id;
        const sql = "update devices SET name = ? where device_id = ? and user_id = ?";
        const [result]: any = await conn.query(sql, [name, device_id, user_id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "ไม่พบอุปกรณ์" });
        }
        res.status(200).json({ device_id, name });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ status: "error", code: error.code, message: error.message });
    }
});

//สร้าง Device Key ใหม่ reset
//device_key อยู่ใน mosqutto dynamic-security.json เก็บแบบ hash ไม่อยู่ใน sql
router.post("/:device_id/reset_key", auth, async (req, res) => {
    try {
        const device_id = req.params.device_id;
        const user_id = (req as any).user.id;

        //const sql1 = "select device_token from devices where device_id = ? and user_id = ?"
        //ถ้าอุปกรณ์ถูกระงับอยู่ token_status = disabled แล้วกด reset key ที่ enableClient จะเปิดอุปกรณ์กลับมาใน mosquitto แต่ใน MySQL ยังเป็น disabled ทั้ง 2 ที่จะไม่ตรงกัน
        const sql1 = "select device_token, token_status from devices where device_id = ? and user_id = ?";
        const [result]: any = await conn.query(sql1, [device_id, user_id]);
        if (result.length === 0) {
            return res.status(404).json({ error: "ไม่พบข้อมูล" });
        }
        const new_key = crypto.randomBytes(12).toString("hex");
        await mqtt_mosqutto_dynsec({ command: "setClientPassword", username: result[0].device_token, password: new_key });

        //mark_03***********/
        //ตัดการเชื่อมต่อจากคนที่เคยเชื่อมด้วย key เก่า
        await mqtt_mosqutto_dynsec({ command: "disableClient", username: result[0].device_token});
        if (result[0].token_status === "active") {
            await mqtt_mosqutto_dynsec({ command: "enableClient", username: result[0].device_token});
        }
        /********** */
        res.status(200).json({ message: "เปลี่ยนรหัสสำเร็จ", device_id, device_token: result[0].device_token, device_key: new_key });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ status: "error", code: error.code, message: error.message });
    }
});