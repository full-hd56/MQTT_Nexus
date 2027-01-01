import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Register } from './pages/register/register';
//import { Router } from '@angular/router'; 
import { MyDevice } from './pages/my-device/my-device';

export const routes: Routes = [
    { path: '', component: Login },
    { path: 'register', component: Register },
    { path: 'login', component: Login },
    { path: "my-device", component: MyDevice},
];
