import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../../features/auth/services/auth.service';

import { Router } from '@angular/router';
import { tap } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.obtenerToken();
  if (!token || !req.url.startsWith('/api/') || req.url === '/api/auth/login') return next(req);
  const request = req.clone({ setHeaders: { Authorization: 'Bearer ' + token } });
  return next(request).pipe(
    tap({
      error: (e) => {
        if (e.status === 401 && auth.obtenerToken() === token) {
          auth.cerrarSesion();
          router.navigate(['/login'], { queryParams: { sesion: 'vencida' } });
        }
      },
    }),
  );
};
