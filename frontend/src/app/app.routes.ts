import { Routes } from '@angular/router';
import { Login } from './features/auth/pages/login/login';
import { Dashboard } from './features/dashboard/pages/dashboard/dashboard';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { VehiculosComponent } from './component/vehiculos/vehiculos.component';
import { Panel } from './panel';
import { Registro } from './registro';

export const routes: Routes = [
  { path: 'login', component: Login },
  {
    path: '',
    component: Panel,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: Dashboard },
      { path: 'vehiculos', component: VehiculosComponent },
      { path: 'fichas', component: VehiculosComponent, data: { catalogo: true } },
      { path: 'admin', component: Registro, canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
