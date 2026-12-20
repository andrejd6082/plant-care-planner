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
  // Before 'plants/:id', so "new" isn't read as a plant id.
  {
    path: 'plants/new',
    title: 'Add a plant · Plant Care Planner',
    loadComponent: () => import('./plants/plant-form/plant-form').then((m) => m.PlantForm),
  },
  {
    path: 'plants/:id/edit',
    title: 'Edit plant · Plant Care Planner',
    loadComponent: () => import('./plants/plant-form/plant-form').then((m) => m.PlantForm),
  },
  {
    path: 'plants/:id',
    title: 'Plant · Plant Care Planner',
    loadComponent: () => import('./plants/plant-detail/plant-detail').then((m) => m.PlantDetail),
  },
  {
    path: 'rooms',
    title: 'Rooms · Plant Care Planner',
    loadComponent: () => import('./board/board').then((m) => m.Board),
  },
  {
    path: 'stats',
    title: 'Statistics · Plant Care Planner',
    loadComponent: () => import('./stats/stats').then((m) => m.Stats),
  },
  { path: '**', redirectTo: 'today' },
];
