import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AppData } from '../../service/app-data';
//this.http.post<any>(`${this.api.url}/user/login`, {  })
import { signal } from '@angular/core';
import { lastValueFrom } from 'rxjs'; //


@Component({
  imports: [],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  //constructor(private router: Router){}

  constructor(private router: Router, private http: HttpClient, private appData: AppData) { }

  error = signal('');

  async log_in(email: string, password: string) {
    try {
      const res: any = await lastValueFrom(
        this.http.post(`${this.appData.url}/user/login`, { email, password })
      );
      localStorage.setItem('token', res.token);

      console.log(res);

      this.router.navigate(['/my-device']);
    } catch (err: any) {
      this.error.set(err.error?.error ?? 'ติดต่อ server ไม่ได้');
      console.log(err);
    }
  }

  change_page_to_register() {
    //console.log("sdwd");
    this.router.navigate(['/register']);
  }
}

