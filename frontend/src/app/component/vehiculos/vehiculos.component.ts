
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { finalize, Subscription } from 'rxjs';
import {
  DatosFicha,
  DatosVehiculo,
  disponibilidades,
  FichaVehiculo,
  TipoTraccion,
  Vehiculo,
  VehiculoService
} from '../../services/vehiculo.service';

const nuevoVehiculo = (): DatosVehiculo => ({
  ficha_id: null,
  precio: null,
  disponibilidad: 'DISPONIBLE',
  descripcion: '',
  imagen_url: '',
  color: '',
  vin: ''
});

@Component({
  selector: 'app-vehiculos',
  imports: [FormsModule, DecimalPipe],
  templateUrl: './vehiculos.component.html',
  styleUrl: './vehiculos.component.css'
})
export class VehiculosComponent implements OnInit {
  constructor(private servicio: VehiculoService) {}

  private readonly destroyRef = inject(DestroyRef);
  private consulta?: Subscription;

  protected readonly disponibilidades = disponibilidades;
  protected readonly maxAnio = new Date().getFullYear() + 1;

  protected readonly vehiculos = signal<Vehiculo[]>([]);
  protected readonly fichas = signal<FichaVehiculo[]>([]);
  protected readonly tracciones = signal<TipoTraccion[]>([]);

  protected readonly errorTracciones = signal('');
  protected readonly cargando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly error = signal('');
  protected readonly errorEdicion = signal('');
  protected readonly mensaje = signal('');

  protected filtros = {
    marca: '',
    modelo: '',
    precioMin: '',
    precioMax: '',
    disponibilidad: '',
    color: '',
    cilindrajeMin: '',
    cilindrajeMax: '',
    traccion: ''
  };

  protected datos = nuevoVehiculo();
  protected creandoFicha = false;

  protected datosFicha: DatosFicha = {
    marca: '',
    modelo: '',
    anio: null,
    version: '',
    cilindraje_cc: null,
    traccion_codigo: ''
  };

  protected id: number | null = null;
  protected formularioAbierto = false;

  ngOnInit() {
    this.servicio.listarTracciones()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.tracciones.set(data),
        error: () => this.errorTracciones.set(
          'No se pudo cargar el catálogo de tracciones.'
        )
      });

    this.buscar();
  }

  protected buscar() {
    this.consulta?.unsubscribe();
    this.error.set('');
    this.cargando.set(true);

    this.consulta = this.servicio.listar(this.filtros)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false))
      )
      .subscribe({
        next: ({ data }) => this.vehiculos.set(data),
        error: (error: HttpErrorResponse) => {
          this.vehiculos.set([]);
          this.error.set(
            error.error?.message || 'No se pudo cargar el inventario.'
          );
        }
      });
  }

  protected editar(vehiculo?: Vehiculo) {
    this.errorEdicion.set('');
    this.mensaje.set('');
    this.id = vehiculo?.id ?? null;

    this.datos = vehiculo ? {
      ficha_id: vehiculo.ficha_id,
      precio: Number(vehiculo.precio),
      disponibilidad: vehiculo.disponibilidad,
      descripcion: vehiculo.descripcion ?? '',
      imagen_url: vehiculo.imagen_url ?? '',
      color: vehiculo.color ?? '',
      vin: vehiculo.vin ?? ''
    } : nuevoVehiculo();

    this.formularioAbierto = true;
    this.creandoFicha = false;
    this.guardando.set(true);

    this.servicio.listarFichas()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false))
      )
      .subscribe({
        next: ({ data }) => this.fichas.set(data),
        error: () => this.errorEdicion.set(
          'No se pudieron cargar las fichas.'
        )
      });
  }

  protected abrirFicha() {
    this.errorEdicion.set('');

    this.datosFicha = {
      marca: '',
      modelo: '',
      anio: null,
      version: '',
      cilindraje_cc: null,
      traccion_codigo: ''
    };

    this.creandoFicha = true;
  }

  protected guardarFicha(formulario: NgForm) {
    if (formulario.invalid || this.guardando()) return;

    this.errorEdicion.set('');
    this.guardando.set(true);

    this.servicio.guardarFicha(this.datosFicha)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false))
      )
      .subscribe({
        next: ({ data }) => {
          this.fichas.update(fichas => [...fichas, data]);
          this.datos.ficha_id = data.id;
          this.creandoFicha = false;
        },
        error: (error: HttpErrorResponse) =>
          this.errorEdicion.set(
            error.error?.message || 'No se pudo guardar la ficha.'
          )
      });
  }

  protected cancelarFicha() {
    this.errorEdicion.set('');
    this.creandoFicha = false;
  }

  protected guardar(formulario: NgForm) {
    if (formulario.invalid || this.guardando()) return;

    this.errorEdicion.set('');
    this.guardando.set(true);

    this.servicio.guardar(this.datos, this.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false))
      )
      .subscribe({
        next: () => {
          this.formularioAbierto = false;
          this.mensaje.set('Vehículo guardado.');
          this.buscar();
        },
        error: (error: HttpErrorResponse) =>
          this.errorEdicion.set(
            error.error?.message || 'No se pudo guardar el vehículo.'
          )
      });
  }

  protected eliminar(vehiculo: Vehiculo) {
    if (
      this.guardando() ||
      !window.confirm(
        '¿Eliminar ' + vehiculo.marca + ' ' + vehiculo.modelo + '?'
      )
    ) return;

    this.mensaje.set('');
    this.error.set('');
    this.guardando.set(true);

    this.servicio.eliminar(vehiculo.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false))
      )
      .subscribe({
        next: () => {
          if (this.id === vehiculo.id) {
            this.formularioAbierto = false;
          }

          this.mensaje.set('Vehículo eliminado.');
          this.buscar();
        },
        error: (error: HttpErrorResponse) =>
          this.error.set(
            error.error?.message || 'No se pudo eliminar el vehículo.'
          )
      });
  }
}
