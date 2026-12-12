import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('crea la aplicación', () => {
    expect(TestBed.createComponent(App).componentInstance).toBeTruthy();
  });

  it('redirige al inventario y muestra los vehículos de la API', async () => {
    const harness = await RouterTestingHarness.create('/');
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/tipos-traccion').flush({ data: [] });
    http.expectOne('/api/vehiculos').flush({
      data: [{
        id: 1, ficha_id: 1, marca: 'Toyota', modelo: 'Corolla', anio: 2024, version: '1.8 FWD',
        color: 'Rojo', cilindraje_cc: 1800, traccion: 'Tracción delantera', vin: null,
        precio: '150000.00', disponibilidad: 'DISPONIBLE', descripcion: null, imagen_url: null,
      }],
    });
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain('Toyota Corolla');
    http.verify();
  });
});
