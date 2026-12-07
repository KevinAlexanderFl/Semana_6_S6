import { Routes } from '@angular/router';
import { LoginComponent } from './login.component';
import { InicioComponent } from './inicio.component';
import { guardia } from './guardia';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'inicio', component: InicioComponent, canActivate: [guardia] },
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: '**', redirectTo: 'login' }
];
