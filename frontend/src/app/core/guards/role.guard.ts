import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../features/auth/services/auth.service';


export const roleGuard: CanActivateFn = (route, state) => {

  const authService = inject(AuthService);
  const router = inject(Router);

  const usuario = authService.obtenerUsuario();

  const rolesPermitidos = route.data['roles'] as string[];

  if (!usuario) {
    return router.createUrlTree(['/login']);
  }

  if (rolesPermitidos.includes(usuario.rol)) {
    return true;
  }

  return router.createUrlTree(['/dashboard']);
};
