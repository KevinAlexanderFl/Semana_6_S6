import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';

export const guardia: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.validarSesion().pipe(
    map(valida => valida ? true : router.createUrlTree(['/login']))
  );
};
