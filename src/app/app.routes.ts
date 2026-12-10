import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'today' },
  {
    path: 'today',
    title: 'Today · Plant Care Planner',
    loadComponent: () => import('./today/today').then((m) => m.Today),
  },
  {
    path: 'plants',
    title: 'Plants · Plant Care Planner',
    loadComponent: () => import('./plants/plant-list/plant-list').then((m) => m.PlantList),
  },
  {
    path: 'plants/:id',
    title: 'Plant · Plant Care Planner',
    loadComponent: () => import('./plants/plant-detail/plant-detail').then((m) => m.PlantDetail),
  },
  { path: '**', redirectTo: 'today' },
];
