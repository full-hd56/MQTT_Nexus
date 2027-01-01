import { Component } from '@angular/core';
import { Router } from '@angular/router'; 

@Component({
  imports: [],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  constructor(private router: Router){}
  change_page_to_login(){
    this.router.navigate(["/login"]);
  }
}
