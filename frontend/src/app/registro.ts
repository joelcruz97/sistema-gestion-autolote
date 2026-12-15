import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { AuthService } from './features/auth/services/auth.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-registro',
  imports: [FormsModule],
  templateUrl: './registro.html',
})
export class Registro {
  auth = inject(AuthService);
  guardando = signal(false);
  error = signal('');
  ok = signal('');
  crear(form: NgForm) {
    if (form.invalid || this.guardando()) return;
    this.ok.set('');
    this.error.set('');
    const datos = form.value;
    if (!datos.nombre.trim() || !datos.apellido.trim()) {
      this.error.set('Completa el nombre y el apellido.');
      return;
    }
    this.guardando.set(true);
    this.auth
      .registrar(datos)
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: () => {
          this.ok.set('Usuario registrado: ' + datos.correo);
          form.resetForm({ rol: 'VENDEDOR' });
        },
        error: (e) =>
          this.error.set(
            e.error?.mensaje || 'No se pudo registrar el usuario. Comprueba la conexión.',
          ),
      });
  }
}
