import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';

export const disponibilidades = ['DISPONIBLE', 'RESERVADO', 'VENDIDO'] as const;

export interface FichaVehiculo {
  id: number;
  marca: string;
  modelo: string;
  anio: number;
  version: string;
}

export interface DatosFicha extends Omit<FichaVehiculo, 'id' | 'anio'> {
  anio: number | null;
  cilindraje_cc: number | null;
  traccion_codigo: string;
}

export interface TipoTraccion {
  codigo: string;
  configuracion: string;
  nombre: string;
}

export interface DatosVehiculo {
  ficha_id: number | null;
  precio: number | null;
  disponibilidad: typeof disponibilidades[number];
  descripcion: string;
  imagen_url: string;
  color: string;
  vin: string;
}

export interface Vehiculo extends Omit<DatosVehiculo, 'precio' | 'descripcion' | 'imagen_url' | 'color' | 'vin'> {
  id: number;
  ficha_id: number;
  marca: string;
  modelo: string;
  anio: number;
  version: string;
  cilindraje_cc: number | null;
  traccion: string | null;
  precio: string;
  descripcion: string | null;
  imagen_url: string | null;
  color: string | null;
  vin: string | null;
}

@Injectable({ providedIn: 'root' })
export class VehiculoService {
  constructor(private http: HttpClient) {}
  private readonly url = '/api/vehiculos';

  listar(filtros: Record<string, string>) {
    let params = new HttpParams();
    for (const [nombre, valor] of Object.entries(filtros)) {
      if (valor.trim()) params = params.set(nombre, valor.trim());
    }
    return this.http.get<{ data: Vehiculo[] }>(this.url, { params });
  }

  listarFichas() {
    return this.http.get<{ data: FichaVehiculo[] }>('/api/fichas-vehiculo');
  }

  listarTracciones() {
    return this.http.get<{ data: TipoTraccion[] }>('/api/tipos-traccion');
  }

  guardarFicha(datos: DatosFicha) {
    return this.http.post<{ data: FichaVehiculo }>('/api/fichas-vehiculo', datos, {
      headers: this.encabezadosAuth()
    });
  }

  guardar(datos: DatosVehiculo, id: number | null) {
    const options = { headers: this.encabezadosAuth() };
    return id === null
      ? this.http.post(this.url, datos, options)
      : this.http.put(this.url + '/' + id, datos, options);
  }

  eliminar(id: number) {
    return this.http.delete(this.url + '/' + id, {
      headers: this.encabezadosAuth()
    });
  }

  private encabezadosAuth(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    return new HttpHeaders({ Authorization: 'Bearer ' + token });
  }
}
