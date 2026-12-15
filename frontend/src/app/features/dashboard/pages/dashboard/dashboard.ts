import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
import { AuthService } from '../../../auth/services/auth.service';
import { VehiculoService, Vehiculo } from '../../../../services/vehiculo.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DecimalPipe, TitleCasePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  usuario = inject(AuthService).obtenerUsuario();
  inventario = signal<Vehiculo[] | null>(null);
  fallo = signal(false);
  private api = inject(VehiculoService);
  grupos = [
    { nombre: 'Total de vehículos', estado: '' },
    { nombre: 'Disponibles', estado: 'DISPONIBLE' },
    { nombre: 'Reservados', estado: 'RESERVADO' },
    { nombre: 'Vendidos', estado: 'VENDIDO' },
  ];
  ngOnInit() {
    this.cargar();
  }
  cargar() {
    this.fallo.set(false);
    this.api
      .listar({})
      .subscribe({ next: (r) => this.inventario.set(r.data), error: () => this.fallo.set(true) });
  }
  cantidad(estado: string) {
    return this.inventario()?.filter((v) => !estado || v.disponibilidad === estado).length ?? '—';
  }
}
