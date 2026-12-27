export interface Device {
  id:           number;
  user_id:      number;
  device_id:    string;
  device_token: string;
  name:         string;
  token_status: string;
  created_at:    string;
  online_status: string;
  last_seen:     string | null;
}