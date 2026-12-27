USE mqtt_nexus;

CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password      VARCHAR(255) NOT NULL,
  role          VARCHAR(20) NOT NULL DEFAULT 'user',
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- อุปกรณ์
CREATE TABLE devices (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  device_id    VARCHAR(50) NOT NULL UNIQUE,
  device_token VARCHAR(50) NOT NULL UNIQUE,
  name         VARCHAR(100) NOT NULL,
  token_status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
  online_status VARCHAR(20) NOT NULL DEFAULT 'offline',
  last_seen    DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);