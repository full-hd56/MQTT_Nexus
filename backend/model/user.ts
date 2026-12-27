export interface User {
  id:         number;
  name:       string;
  email:      string;
  password:   string;
  role:       string;
  created_at: string;
}

export interface User_login{
    email:      string;
    password:    string;
}