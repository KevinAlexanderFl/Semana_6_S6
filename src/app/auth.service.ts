import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, Observable, of, switchMap, tap } from 'rxjs';
import { CsrfService } from './csrf.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = 'https://localhost:7041/api/auth';
  nombre = signal('');

  constructor(private http: HttpClient, private csrf: CsrfService) {}

  private obtenerCsrf(): Observable<void> {
    return this.http.get<{ token: string }>(this.api + '/csrf').pipe(
      tap(respuesta => this.csrf.token = respuesta.token),
      map(() => undefined)
    );
  }

  entrar(usuario: string, clave: string): Observable<void> {
    return this.obtenerCsrf().pipe(
      switchMap(() => this.http.post<{ nombre: string }>(this.api + '/login', { usuario, clave })),
      tap(respuesta => this.guardarNombre(respuesta.nombre)),
      map(() => undefined)
    );
  }

  validarSesion(): Observable<boolean> {
    return this.http.get<{ nombre: string }>(this.api + '/session').pipe(
      map(respuesta => {
        this.guardarNombre(respuesta.nombre);
        return true;
      }),
      catchError(() => {
        this.limpiar();
        return of(false);
      })
    );
  }

  salir(): Observable<void> {
    return this.obtenerCsrf().pipe(
      switchMap(() => this.http.post(this.api + '/logout', {})),
      tap(() => this.limpiar()),
      map(() => undefined)
    );
  }

  limpiar(): void {
    this.nombre.set('');
    this.csrf.token = '';
    localStorage.removeItem('nombreUsuario');
  }

  private guardarNombre(nombre: string): void {
    this.nombre.set(nombre);
    localStorage.setItem('nombreUsuario', nombre);
  }
}
