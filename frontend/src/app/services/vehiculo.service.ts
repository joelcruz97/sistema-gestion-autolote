import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';

export const disponibilidades = ['DISPONIBLE', 'RESERVADO', 'VENDIDO'] as const;

export interface FichaVehiculo {
  id: number;
  marca: string;
  modelo: string;
  anio: number;
  version: string;
  cilindraje_cc: number | null;
  traccion_codigo: string | null;
}

export interface DatosFicha extends Omit<FichaVehiculo, 'id' | 'anio'> {
  anio: number | null;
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
  disponibilidad: (typeof disponibilidades)[number];
  descripcion: string;
  imagen_url: string;
  color: string;
  vin: string;
}

export interface Vehiculo extends Omit<
  DatosVehiculo,
  'precio' | 'descripcion' | 'imagen_url' | 'color' | 'vin'
> {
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

interface RespuestaVehiculo { data: { id: number; ficha_id?: number } }

@Injectable({ providedIn: 'root' })
export class VehiculoService {
  constructor(private http: HttpClient) {}

  private readonly url = '/api/vehiculos';

  listar(filtros: Record<string, string>) {
    let params = new HttpParams();

    for (const [nombre, valor] of Object.entries(filtros)) {
      if (valor.trim()) {
        params = params.set(nombre, valor.trim());
      }
    }

    return this.http.get<{ data: Vehiculo[] }>(this.url, { params });
  }

  listarFichas() {
    return this.http.get<{ data: FichaVehiculo[] }>('/api/fichas-vehiculo');
  }

  listarTracciones() {
    return this.http.get<{ data: TipoTraccion[] }>('/api/tipos-traccion');
  }


  detalle(id: number) {
    return this.http.get<{ data: Vehiculo }>(this.url + '/' + id);
  }

  private prepararDatos(datos: DatosVehiculo, foto?: File, ficha?: DatosFicha) {
    const campos = ficha ? { ...datos, ...ficha } : datos;
    let body: DatosVehiculo | FormData = campos;
    if (foto) {
      const form = new FormData();
      for (const [nombre, valor] of Object.entries(campos)) {
        if (nombre !== 'imagen_url' && valor != null) form.append(nombre, String(valor));
      }
      form.append('imagen', foto);
      body = form;
    }
    return body;
  }

  crear(datos: DatosVehiculo, foto?: File, ficha?: DatosFicha) {
    return this.http.post<RespuestaVehiculo>(this.url, this.prepararDatos(datos, foto, ficha));
  }

  actualizar(id: number, datos: DatosVehiculo, foto?: File) {
    return this.http.put<RespuestaVehiculo>(this.url + '/' + id, this.prepararDatos(datos, foto));
  }

  eliminar(id: number) {
    return this.http.delete(this.url + '/' + id);
  }
}
