import { Routes } from '@angular/router';
import { VehiculosComponent } from './component/vehiculos/vehiculos.component';

export const routes: Routes = [
  { path: '', redirectTo: 'vehiculos', pathMatch: 'full' },
  { path: 'vehiculos', component: VehiculosComponent }
];
