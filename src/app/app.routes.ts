import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'data-visualization',
    loadComponent: () => import('./components/data-visualization/data-visualization.component').then(m => m.DataVisualizationComponent)
  },
  {
    path: 'recruitment',
    loadComponent: () => import('./components/recruitment/recruitment.component').then(m => m.RecruitmentComponent)
  },
  {
    path: 'candidates',
    loadComponent: () => import('./components/candidates/candidates.component').then(m => m.CandidatesComponent)
  },
  {
    path: '**',
    redirectTo: '/dashboard'
  }
];
