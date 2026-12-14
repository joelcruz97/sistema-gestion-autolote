import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface LoginRequest {
    correo: string;
    password: string;
}

export interface Usuario {
    id: number;
    nombre: string;
    apellido: string;
    correo: string;
    rol: 'ADMIN' | 'VENDEDOR';
}

export interface LoginResponse {
    mensaje: string;
    token: string;
    usuario: Usuario;
}

@Injectable({
    providedIn: 'root'
})
export class AuthService {

    private http = inject(HttpClient);

    private apiUrl = 'http://localhost:3000/api/auth';


    login(datos: LoginRequest): Observable<LoginResponse> {
        return this.http.post<LoginResponse>(
            `${this.apiUrl}/login`,
            datos
        );
    }

    registrar(datos: {
        nombre: string;
        apellido: string;
        correo: string;
        password: string;
    }): Observable<{ mensaje: string }> {
        return this.http.post<{ mensaje: string }>(
            `${this.apiUrl}/registrar`,
            datos
        );
    }
    guardarSesion(respuesta: LoginResponse): void {
        sessionStorage.setItem('token', respuesta.token);

        sessionStorage.setItem(
            'usuario',
            JSON.stringify(respuesta.usuario)
        );
    }
    obtenerToken(): string | null {
        return sessionStorage.getItem('token');
    }
    obtenerUsuario(): Usuario | null {
        const usuario = sessionStorage.getItem('usuario');

        return usuario ? JSON.parse(usuario) as Usuario : null;
    }
    cerrarSesion(): void {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('usuario');
    }
}
