net start MySQL84
start "mosquitto" cmd /k "cd /d D:\mosquitto && mosquitto -c D:\MQTT_project\mosquitto\mosquitto.conf -v"
start "influxdb" cmd /k "cd /d D:\influxdb && influxd"
timeout /t 5
start "backend" cmd /k "cd /d D:\MQTT_project\backend && npm run dev"
start "frontend" cmd /k "cd /d D:\MQTT_project\frontend && ng serve"