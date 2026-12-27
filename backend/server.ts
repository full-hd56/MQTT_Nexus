import http from "http";
import { app } from "./app";
//import { mqtt_client } from "./mqttconnect";  
import "./mqttconnect";  ////เพื่อให้ต่อตอนเปิด server
/*
TypeScript จะตัด import ที่ไม่ได้ใช้ทิ้งตอนแปลงเป็น JavaScript ใน server.ts 
ไม่ได้ใช้ mqtt_client เลย ไฟล์ mqttconnect.ts จะไม่ถูกโหลด และ backend จะไม่ต่อ MQTT โดยไม่มี error เตือน
*/

// ใช้ PORT ตัวพิมพ์ใหญ่ตามมาตรฐานสากล (เพราะพวกบริการโฮสติ้ง เช่น Render จะส่งค่ามาเป็นตัวพิมพ์ใหญ่เท่านั้น)
const port = process.env.PORT || 3000;
const server = http.createServer(app);

server.listen(port, () => {
  console.log(`Server is started on port ${port}`);
}).on("error", (error) => {
  console.error(error);
});
