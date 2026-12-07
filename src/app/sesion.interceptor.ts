import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { CsrfService } from './csrf.service';

export const sesionInterceptor: HttpInterceptorFn = (request, next) => {
  const csrf = inject(CsrfService);
  let headers = request.headers;

  if (request.method !== 'GET' && csrf.token) {
    headers = headers.set('X-CSRF-TOKEN', csrf.token);
  }

  return next(request.clone({ withCredentials: true, headers }));
};
