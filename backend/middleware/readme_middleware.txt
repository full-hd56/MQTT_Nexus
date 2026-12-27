middleware คืออะไร
==================
middleware คือฟังก์ชันที่ทำงาน "คั่นกลาง" ระหว่างคำขอที่เข้ามา กับ API ปลายทาง
ใช้ตรวจสอบหรือเตรียมข้อมูลก่อนที่ API จะทำงาน

    คำขอ (request)  -->  middleware  -->  API (controller)  -->  คำตอบ (response)

middleware ทำได้ 2 อย่าง
  1. ให้ผ่าน    : เรียก next() เพื่อไปทำงานต่อที่ API
  2. ไม่ให้ผ่าน : ตอบกลับเอง เช่น res.status(401) แล้วจบ ไม่ไปถึง API


auth.ts : ตรวจ token (JWT)
==========================
หน้าที่ : ตรวจว่าผู้เรียก API ล็อกอินแล้วหรือยัง

ขั้นตอน
  1. อ่าน header "Authorization: Bearer <token>"
  2. ไม่มี header หรือรูปแบบผิด          -> ตอบ 401
  3. ตรวจ token ด้วย jwt.verify()
     - token ปลอม / ถูกแก้ / หมดอายุ     -> ตอบ 401
  4. token ถูกต้อง
     - เก็บข้อมูลในบัตร { id, role } ไว้ที่ req.user
     - เรียก next() ไปทำงานต่อที่ API

ทำไมต้องมี
  - ไม่ต้องเขียนโค้ดตรวจ token ซ้ำในทุก API
  - API รู้ว่าใครเป็นคนเรียก จาก req.user.id (แก้ไม่ได้ เพราะมีลายเซ็น)
    ต่างจากการให้เว็บส่ง user_id มาเอง ซึ่งแก้ค่าได้


วิธีใช้
=======
1. import ในไฟล์ controller
       import { auth } from "../middleware/auth";

2. ใส่คั่นระหว่าง path กับฟังก์ชันของ API
       router.get("/me", auth, async (req, res) => { ... });

   API ที่ไม่ใส่ auth  = ใครก็เรียกได้ (เช่น /register, /login)
   API ที่ใส่ auth     = ต้องล็อกอินก่อน

3. ใน API ดึงข้อมูลผู้ใช้ที่ล็อกอินอยู่จาก
       (req as any).user.id
       (req as any).user.role

4. ฝั่งผู้เรียกต้องแนบ token มาใน header ทุกครั้ง
       Authorization: Bearer eyJhbGciOi...

   ทดสอบด้วย curl
       curl http://localhost:3000/api/user/me -H "Authorization: Bearer <token>"


ผลตอบกลับ
=========
  token ถูกต้อง           -> ไปทำงานที่ API ตามปกติ
  ไม่ส่ง token            -> 401
  token ถูกแก้ / ปลอม      -> 401
  token หมดอายุ (เกิน 1 วัน) -> 401 ต้องล็อกอินใหม่


หมายเหตุ
========
- token อ่านข้างในได้ (ลองที่ jwt.io) แต่แก้ไม่ได้ จึงห้ามใส่ข้อมูลลับ เช่น password
- JWT_SECRET ใน .env ใช้ทั้งตอนสร้างและตรวจ token ห้ามรั่ว
  ถ้าเปลี่ยนค่า token ที่ออกไปแล้วจะใช้ไม่ได้ทั้งหมด