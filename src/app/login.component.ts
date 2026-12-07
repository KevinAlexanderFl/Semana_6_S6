import { Component } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html'
})
export class LoginComponent {
  formulario = new FormGroup({
    usuario: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    clave: new FormControl('', { nonNullable: true, validators: [Validators.required] })
  });
  mensaje = '';
  enviando = false;

  constructor(private auth: AuthService, private router: Router) {}

  ingresar(): void {
    if (this.formulario.invalid || this.enviando) return;

    this.enviando = true;
    this.mensaje = '';

    const { usuario, clave } = this.formulario.getRawValue();

    this.auth.entrar(usuario, clave).subscribe({
      next: () => {
        this.enviando = false;
        this.router.navigateByUrl('/inicio');
      },
      error: error => {
        this.enviando = false;
        this.mensaje = error.status === 401
          ? 'Usuario o contraseña incorrectos.'
          : error.status === 429
            ? 'Demasiados intentos. Intenta nuevamente en un minuto.'
            : 'No fue posible iniciar sesión.';
      }
    });
  }
}
