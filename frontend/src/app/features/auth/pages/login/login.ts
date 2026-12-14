import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  mensajeError = signal(
    location.search.includes('sesion=vencida') ? 'Tu sesión venció. Ingresa nuevamente.' : '',
  );
  enviando = signal(false);
  visible = false;

  formulario = this.fb.group({
    correo: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  iniciarSesion(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    if (this.enviando()) return;
    this.enviando.set(true);
    this.mensajeError.set('');
    const datos = this.formulario.getRawValue();

    this.authService
      .login({
        correo: datos.correo!,
        password: datos.password!,
      })
      .subscribe({
        next: (respuesta) => {
          this.authService.guardarSesion(respuesta);
          this.router.navigate(['/dashboard']);
        },
        error: (e) => {
          this.enviando.set(false);
          this.mensajeError.set(
            e.status === 500
              ? 'El servidor no pudo iniciar la sesión. Revisa la conexión con MySQL.'
              : e.error?.mensaje || 'No se pudo conectar con la API.',
          );
        },
      });
  }
}
