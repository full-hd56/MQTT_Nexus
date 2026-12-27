import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";  //JSON Web Token

export function auth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;  //ด้ข้อความ "Bearer eyJhbGci...." หรือ undefined ถ้าไม่ได้ส่งมา
  //เช็กว่ามีและรูปแบบถูก
  if (!header || !header.startsWith("Bearer ")) {  //มีช่องว่างหลัง Bearer ด้วย
    return res.status(401).json({ error: "กรุณาเข้าสู่ระบบ" }); 
  }
  const token = header.split(" ")[1];  //[1] = eyJhbGci...
  //ตรวจ jwt jason web token
  try{
    const data = jwt.verify(token as string, process.env.JWT_SECRET as string);

    (req as any).user = data; //req (headers, body, params, ....) ไม่มี user as any = ปิดการตรวจชนิดเฉพาะตรงนั้น
    next();
    //ฝากข้อมูลผู้ใช้ไว้กับคำขอ เพื่อให้ API ที่ทำงานต่อจากนี้หยิบไปใช้
    /*
        ตรวจ token ผ่าน                        
        data = { id: 1, role: "user" }        
        req.user = data   - ส่ง req ต่อ ->   req.user.id   → ได้ 1
        next()                         ใช้ id ไป SELECT ข้อมูล
    */

  } catch(error) {
    return res.status(401).json({ error: "jwt ไม่ถูกต้องหรือหมดอายุ" });
  }
}