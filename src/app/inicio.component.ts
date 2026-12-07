import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-inicio',
  standalone: true,
  templateUrl: './inicio.component.html'
})
export class InicioComponent {
  mensaje = '';
  saliendo = false;

  constructor(public auth: AuthService, private router: Router) {}

  salir(): void {
    this.saliendo = true;
    this.auth.salir().subscribe({
      next: () => this.router.navigateByUrl('/login'),
      error: () => {
        this.saliendo = false;
        this.mensaje = 'No se pudo cerrar la sesión. Intenta nuevamente.';
      }
    });
  }
}
