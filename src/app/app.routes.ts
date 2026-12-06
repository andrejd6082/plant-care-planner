import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'plants' },
  {
    path: 'plants',
    title: 'Plants · Plant Care Planner',
    loadComponent: () => import('./plants/plant-list/plant-list').then((m) => m.PlantList),
  },
  { path: '**', redirectTo: 'plants' },
];
