import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './features/auth/services/auth.service';

@Component({
  selector: 'app-panel',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './panel.html'
})
export class Panel {
  private auth = inject(AuthService);
  private router = inject(Router);
  usuario = this.auth.obtenerUsuario();

  salir() {
    this.auth.cerrarSesion();
    this.router.navigateByUrl('/login');
  }
}
