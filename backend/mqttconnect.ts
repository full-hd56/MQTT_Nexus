import "dotenv/config";
import mqtt from "mqtt";
import { conn } from "./dbconnect";  //   ./ อยู่โฟลเดอร์เดียวกัน

//influx
import { Point } from "@influxdata/influxdb-client";
import { write_influx_api } from "./influxconnect";

//เชื่อมต่อ mqtt
export const mqtt_client = mqtt.connect(process.env.MQTT_URL as string,
  { username: process.env.MQTT_ADMIN_USER as string, password: process.env.MQTT_ADMIN_PASSWORD as string });
mqtt_client.on("connect", () => {
  console.log("MQTT connected");
});

/********* influx */
mqtt_client.on("connect", () => {
  mqtt_client.subscribe("nexus/+/data");

  mqtt_client.subscribe("nexus/+/status"); //mark_02 
  //nexus/d_xxx/status "online" ->Mosquitto -> backend -> UPDATE devices SET online_status='online', last_seen=NOW()

  
});
//////////////////////////////

//test
/*mqtt_client.on("connect", () => {
  mqtt_client.subscribe(["nexus/+/data", "nexus/+/status"], (err, granted) => {
    console.log("subscribe:", err?.message, granted); // qos  หรือมี error  ถูกปฏิเสธ
  });
});*/


mqtt_client.on("error", (err) => {
  //console.log("MQTT connected error")
  console.error("MQTT error:", err.message);
});


//******************************************** */
const DYNSEC_TOPIC = "$CONTROL/dynamic-security/v1";

// รับคำตอบจาก Mosquitto
mqtt_client.subscribe(DYNSEC_TOPIC + "/response");

// ส่งคำสั่ง แล้วรอคำตอบ (เหมือน mosquitto_ctrl)
export function mqtt_mosqutto_dynsec(command: any): Promise<void> {
  return new Promise((resolve, reject) => {
    const onMessage = (topic: string, message: Buffer) => {
      if (topic !== DYNSEC_TOPIC + "/response") return;
      mqtt_client.off("message", onMessage);
      const res = JSON.parse(message.toString()).responses[0];
      if (res.error) reject(new Error(res.error));
      else resolve();
    };
    mqtt_client.on("message", onMessage);
    mqtt_client.publish(DYNSEC_TOPIC, JSON.stringify({ commands: [command] }));
  });
}

//******************** influx รับข้อมูลเซนเซอร์ */
mqtt_client.on("message", (topic, message) => {
  //topic ลงท้ายด้วย data , รับ data, รับเฉพาะข้อมูล
  if (!topic.endsWith("/data")) {
    return;
  }
  const device_id = topic.split("/")[1];   //nexus/d_9d38f965/data = d_9d38f965
  if (!device_id) {
    return;  //กรณีไม่มี [1]
  }
  try {

    /*const data = JSON.parse(message.toString());  //แปลงข้อความเป็น json
    const point = new Point("sensor").tag("device_id", device_id)
      .floatField("temp", data.temp)
      .floatField("humidity", data.humidity)
      .intField("lux", data.lux)
      .intField("soil", data.soil)
      .stringField("led", data.led);   //topic ต้องตรง
    writeApi.writePoint(point);*/

    //แบบยืดหยุ่น ส่งอะไรมาก็เก็บตามนั้น
    const data = JSON.parse(message.toString());  //แปลงข้อความเป็น json 
    const point = new Point("sensor").tag("device_id", device_id);
    // วนทุก key ใน JSON แล้วเลือกชนิดตามค่าที่ส่งมา
    for (const key in data) {
      const value = data[key];
      if (typeof value === "number") {
        point.floatField(key, value);
      } else if (typeof value === "boolean") {
        point.booleanField(key, value);
      } else if (typeof value === "string") {
        point.stringField(key, value);
      }
    }
    write_influx_api.writePoint(point);
  } catch (error: any) {
    console.error("ข้อมูลผิด", device_id, error.message);
  }

});

//แยกจากของ influx//////  /status เอาเฉพาะ topic ที่ลงท้าย status
//กันค่าแปลก ข้อความว่างที่ส่งตอนลบอุปกรณ์ จะไม่ไปเขียนทับในฐานข้อมูล
mqtt_client.on("message", async (topic, message)=>{ //last_seen อัปเดตแค่ตอนสถานะเปลี่ยน
                          //async ต่อ db
  if (!topic.endsWith("/status")) {           //ไม่อับเดต sql ถี่
    return;
  }
  const device_id = topic.split("/")[1]; //ถ้า device_id ไม่มีในตาราง ไม่มีแถวไหนถูกแก้ ไม่ error
  if(!device_id){
    return;
  }
  try{
    const status = message.toString(); //data จาก status เป็น Buffer ไม่ใช่ข้อความ

    //log test
    //console.log("status:", topic, JSON.stringify(status));
    ////

    if(status !== "online" && status !== "offline"){
      return;
    }
    const sql ="update devices set online_status = ?, last_seen = NOW() where device_id = ?"
    await conn.query(sql,[status,device_id]);
    
    //log test
    //const [result]: any = await conn.query(sql, [status, device_id]);
    //console.log("affectedRows:", result.affectedRows);
    /////

    //ค่าเริ่มต้นของ PubSubClient offline 15 วินาที 
    //New client connected ... as esp32-d_9d38f965 (p4, c1, k15, ...) keep-alive 15 วิ

  }catch(error: any){
    console.error(error.message);
  }
})
///////////////////////////
/******************************************************* */


/*
// mosquitto_ctrl dynsec createClient dt_xxx  +  addClientRole dt_xxx device
await dynsec({
  command: "createClient",
  username: "dt_xxx",
  password: "key_xxx",
  roles: [{ rolename: "device" }],
});
*/


/************************************************ */


//lwt, keep alive
//client.setKeepAlive(10);  10 วินาที ในโคด บอร์ด


