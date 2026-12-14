import { Component, inject } from '@angular/core';
import { AuthService } from '../../../auth/services/auth.service';

@Component({
  selector: 'app-dashboard',
  imports: [],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private authService = inject(AuthService);

  usuario = this.authService.obtenerUsuario();

  cerrarSesion(): void {
  this.authService.cerrarSesion();
  window.location.href = '/login';
}
}
