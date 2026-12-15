import {
  Component,
  ViewChild,
  ElementRef,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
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
  VehiculoService,
} from '../../services/vehiculo.service';

const nuevoVehiculo = (): DatosVehiculo => ({
  ficha_id: null,
  precio: null,
  disponibilidad: 'DISPONIBLE',
  descripcion: '',
  imagen_url: '',
  color: '',
  vin: '',
});

@Component({
  selector: 'app-vehiculos',
  imports: [FormsModule, DecimalPipe, TitleCasePipe, RouterLink],
  templateUrl: './vehiculos.component.html',
  styleUrl: './vehiculos.component.css',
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
    traccion: '',
  };

  protected datos = nuevoVehiculo();

  protected datosFicha: DatosFicha = {
    marca: '',
    modelo: '',
    anio: null,
    version: '',
    cilindraje_cc: null,
    traccion_codigo: '',
  };

  protected id: number | null = null;
  protected formularioAbierto = false;

  private ruta = inject(ActivatedRoute);
  catalogo = !!this.ruta.snapshot.data['catalogo'];
  @ViewChild('modal', { static: true }) modal!: ElementRef<HTMLDialogElement>;
  detalle = signal<Vehiculo | null>(null);
  borrar = false;
  avanzados = false;
  archivo?: File;
  vista = '';
  consultaFicha = '';
  filtrosIniciales = { ...this.filtros };

  ngOnInit() {
    const params = this.ruta.snapshot.queryParamMap;
    const estado = params.get('estado');
    if (estado && this.disponibilidades.some((d) => d === estado))
      this.filtros.disponibilidad = estado;
    this.destroyRef.onDestroy(() => this.quitarFoto());
    this.servicio
      .listarTracciones()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.tracciones.set(data),
        error: () => this.errorTracciones.set('No se pudo cargar el catálogo de tracciones.'),
      });

    if (this.catalogo) {
      this.cargarFichas();
      if (params.get('nuevo')) this.nuevo();
      return;
    }
    this.buscar();
    if (params.get('id')) this.ver(Number(params.get('id')));
  }

  cargarFichas() {
    this.error.set('');
    this.servicio.listarFichas().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => this.fichas.set(r.data),
      error: () => this.error.set('No se pudieron cargar las fichas.')
    });
  }

  fichaSeleccionada() {
    return this.fichas().find(f => f.id === this.datos.ficha_id);
  }

  fichaAbierta: number | null = null;
  errorUnidades = signal('');

  mostrarFicha(id: number, actualizar = false) {
    this.consulta?.unsubscribe();
    if (this.fichaAbierta === id && !actualizar) {
      this.fichaAbierta = null;
      return;
    }
    this.fichaAbierta = id;
    this.errorUnidades.set('');
    this.vehiculos.set([]);
    this.cargando.set(true);
    this.consulta = this.servicio.listar({ ficha_id: String(id) })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.cargando.set(false)))
      .subscribe({
        next: r => this.vehiculos.set(r.data.filter(v => v.ficha_id === id)),
        error: () => this.errorUnidades.set('No se pudieron consultar los vehículos de esta ficha.')
      });
  }

  nombreTraccion(codigo: string | null) {
    return this.tracciones().find(t => t.codigo === codigo)?.nombre || codigo || 'Sin especificar';
  }

  enCatalogo() {
    const q = this.consultaFicha.toLowerCase().trim();
    return this.fichas().filter((f) =>
      [f.marca, f.modelo, f.anio, f.version].join(' ').toLowerCase().includes(q),
    );
  }

  limpiar() {
    this.filtros = { ...this.filtrosIniciales };
    this.buscar();
  }

  abrir() {
    this.errorEdicion.set('');
    this.mensaje.set('');
    if (!this.modal.nativeElement.open) this.modal.nativeElement.showModal();
    this.modal.nativeElement.scrollTop = 0;
  }

  cerrar() {
    this.modal.nativeElement.close();
    this.formularioAbierto = false;
    this.id = null;

    this.detalle.set(null);
    this.quitarFoto();
  }

  ver(id: number, borrar = false) {
    this.error.set('');
    this.borrar = borrar;
    this.guardando.set(true);
    this.servicio
      .detalle(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: (r) => {
          this.detalle.set(r.data);
          this.abrir();
        },
        error: (e) => this.error.set(e.error?.message || 'No se pudo consultar el vehículo.'),
      });
  }

  quitarFoto() {
    if (this.vista) URL.revokeObjectURL(this.vista);
    this.vista = '';
    this.archivo = undefined;
  }

  elegirFoto(input: HTMLInputElement) {
    const foto = input.files?.[0];
    this.quitarFoto();
    this.errorEdicion.set('');
    if (!foto) return;
    if (
      foto.size > 5 * 1024 * 1024 ||
      !['image/jpeg', 'image/png', 'image/webp'].includes(foto.type)
    ) {
      this.errorEdicion.set('Elige una foto JPG, PNG o WebP de hasta 5 MB.');
      input.value = '';
      return;
    }
    this.archivo = foto;
    this.vista = URL.createObjectURL(foto);
  }

  protected buscar() {
    this.consulta?.unsubscribe();
    this.error.set('');
    this.cargando.set(true);

    this.consulta = this.servicio
      .listar(this.filtros)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: ({ data }) => this.vehiculos.set(data),
        error: (error: HttpErrorResponse) => {
          this.vehiculos.set([]);
          this.error.set(error.error?.message || 'No se pudo cargar el inventario.');
        },
      });
  }

  protected nuevo(fichaId: number | null = null) {
    this.id = null;
    this.datos = { ...nuevoVehiculo(), ficha_id: fichaId };
    this.datosFicha = {
      marca: '', modelo: '', anio: null, version: '', cilindraje_cc: null, traccion_codigo: ''
    };
    this.formularioAbierto = true;
    this.abrir();
  }

  protected editar(vehiculo: Vehiculo) {
    this.id = vehiculo.id;
    this.datos = {
      ficha_id: vehiculo.ficha_id,
      precio: Number(vehiculo.precio),
      disponibilidad: vehiculo.disponibilidad,
      descripcion: vehiculo.descripcion ?? '',
      imagen_url: vehiculo.imagen_url ?? '',
      color: vehiculo.color ?? '',
      vin: vehiculo.vin ?? '',
    };
    this.formularioAbierto = true;
    this.abrir();
  }

  protected guardar(formulario: NgForm) {
    if (!this.catalogo || !this.formularioAbierto || formulario.invalid || this.guardando()) return;

    this.errorEdicion.set('');
    this.guardando.set(true);

    const id = this.id;
    const ficha = this.datos.ficha_id === null ? this.datosFicha : undefined;
    const solicitud = id === null
      ? this.servicio.crear(this.datos, this.archivo, ficha)
      : this.servicio.actualizar(id, this.datos, this.archivo);

    solicitud
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: ({data}) => {
          const fichaId = data.ficha_id ?? this.datos.ficha_id;
          if (this.datos.ficha_id === null) this.cargarFichas();
          this.cerrar();
          this.consultaFicha = '';
          this.mensaje.set('Vehículo #' + data.id + (id === null ? ' registrado.' : ' actualizado.'));
          if (fichaId) this.mostrarFicha(fichaId, true);
        },
        error: (error: HttpErrorResponse) =>
          this.errorEdicion.set(error.error?.message || 'No se pudo guardar el vehículo.'),
      });
  }

  protected eliminar(vehiculo: Vehiculo) {
    if (!this.catalogo || this.guardando()) return;

    this.mensaje.set('');
    this.error.set('');
    this.guardando.set(true);

    this.servicio
      .eliminar(vehiculo.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: () => {
          this.cerrar();

          this.mensaje.set('Vehículo eliminado.');
          this.mostrarFicha(vehiculo.ficha_id, true);
        },
        error: (e: HttpErrorResponse) =>
          this.errorEdicion.set(
            e.status === 409
              ? 'No se puede eliminar este vehículo porque tiene consultas o ventas asociadas. Se conservó el registro.'
              : e.error?.message || 'No se pudo eliminar el vehículo.',
          ),
      });
  }
}
