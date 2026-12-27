import express from "express";
import bcrypt from "bcryptjs";
import { conn } from "../dbconnect";
import { User, User_login } from "../model/user"
import jwt from "jsonwebtoken";
import { auth } from "../middleware/auth";

export const router = express.Router();

router.post("/register", async (req, res) => {
    try {
        const user: User = req.body;
        if (!user.name || !user.email || !user.password) {
            return res.status(400).json({ error: "กรอกไม่ครบ" });
        }

        //hash password
        const password_hash = await bcrypt.hash(user.password, 10);

        /*
            ส่วน	ความหมาย
            bcrypt.hash(...)	ฟังก์ชันเข้ารหัส
            10	ความยาก (salt rounds) ยิ่งมากยิ่งถอดยาก แต่ช้าลง 10 คือค่ามาตรฐาน
            await	รอให้เข้ารหัสเสร็จก่อน เพราะใช้เวลาเล็กน้อย
            hashed	ผลลัพธ์ เช่น $2b$10$N9qo8uLOickgx2ZMRZoMye...
        */

        const sql = "INSERT INTO `users`(`name`, `email`, `password`) VALUES (?,?,?)";
        const [result]: any = await conn.query(sql, [user.name, user.email, password_hash]);
        res.status(201).json({ id: result.insertId, name: user.name, email: user.email });
        //ใช่ insertId จากการ insert ไม่ .id


    } catch (error: any) {
        // อีเมลซ้ำ เพราะตั้ง UNIQUE ไว้
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ error: "อีเมลนี้ถูกใช้แล้ว" });
        }
        console.error(error);
        res.status(500).json({ error: error.code, message: error.message });
    }
});

//login
router.post("/login", async (req, res) => {
    try {
        const user_login: User_login = req.body;
        if (!user_login.email || !user_login.password) {
            return res.status(400).json({ error: "ขาด email หรือ password" });
        }
        //const email = user_login.email;

        const sql = "select * from users where email = ?";
        const [result]: any = await conn.query(sql, [user_login.email]);
        if (result.length === 0) {
            return res.status(401).json({ error: "email หรือ password ไม่ถูกต้อง" });
        }
        const user: User = result[0];
        const match = await bcrypt.compare(user_login.password, user.password);
        if (!match) {
            return res.status(401).json({ error: "email หรือ password ไม่ถูกต้อง" });
        }
        //แก้ url ดู id อื่นได้
        const token = jwt.sign(
            { id: user.id, role: user.role },     // 1. ข้อมูลในบัตร
            process.env.JWT_SECRET as string,     // 2. กุญแจเซ็น จาก .env
            { expiresIn: "1d" }                   // 3. หมดอายุใน 1 วัน      //ไม่มีname, email, password
        );
        res.status(200).json({token, id: user.id, name: user.name, email: user.email, role: user.role});

    } catch (error: any) {
        console.error(error);
        res.status(500).json({ error: error.code, message: error.message });
    }

});

//mark_01
//get me
//Express ใส่ฟังก์ชันได้หลายตัว เรียงกัน มันจะทำงานตามลำดับจากซ้ายไปขวา
router.get("/me", auth, async(req, res)=>{            // // มี auth ต้องล็อกอินก่อน
//"me"    auth   async
//path    ตัวที่1   ตัวที่2
    try{
        const id = (req as any).user.id;
        const sql="SELECT id, name, email, role, created_at FROM users WHERE id = ?"  //ไม่เอา password
        const [result]: any =  await conn.query(sql, [id]);  //await conn.query(sql,id);
        if (result.length === 0) {
            return res.status(404).json({ error: "หาไม่เจอ , token ถูก แต่บัญชีถูกลบไปแล้ว" });
        }
        res.status(200).json(result[0]);
    }catch(error: any){
        console.error(error);
        return res.status(500).json({error: error.code, message: error.message });
    }
    
});