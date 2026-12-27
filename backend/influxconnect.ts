import "dotenv/config";
import { InfluxDB } from "@influxdata/influxdb-client";

const influx = new InfluxDB({
  url: process.env.INFLUX_URL as string,
  token: process.env.INFLUX_TOKEN as string,
});

//////เขียนข้อมูลลง bucket
export const write_influx_api = influx.getWriteApi(
  process.env.INFLUX_ORG as string,
  process.env.INFLUX_BUCKET as string,
  "s",                          // ความละเอียดเวลา s วินาที
  { flushInterval: 1000 }       // ส่งเข้า InfluxDB ทุก 1 วินาที
);

////////////ตัวอ่านข้อมูลจาก bucket
export const query_influx_api = influx.getQueryApi(process.env.INFLUX_ORG as string);
///////////

/*
sql
database: mqtt_nexus
table: devices
ที่เก็บข้อมูลทั้งหมด

InfluxDB
bucket: sensor_data  (database) bucket มีเพิ่มจาก database คือ อายุของข้อมูล
measurement sensor (table)
กลุ่มข้อมูลชนิดเดียวกัน



flushInterval: ไลบรารีจะรวบรวมข้อมูลไว้ก่อน แล้วส่งเป็นชุด ค่าเริ่มต้นนานถึง 60 วินาที ตั้ง 1 วินาทีจะได้เห็นผลเร็วตอนทดสอบ
*/