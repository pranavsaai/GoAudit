import { Routes } from '@angular/router';
import { HomePage } from './home/home.page';
import { AuthGuard } from './auth.guard';
import { RoleGuard } from './role.guard';

export const routes: Routes = [
  { path: '', component: HomePage },
  { path: 'login', loadComponent: () => import('./login/login.component').then(m => m.LoginComponent) },
  { path: 'signup', loadComponent: () => import('./signup/signup.component').then(m => m.SignupComponent) },
  {
    path: 'client',
    redirectTo: 'client/dashboard',
    pathMatch: 'full'
  },
  {
    path: 'client/dashboard',
    loadComponent: () => import('./client/dashboard/client-dashboard.component').then(m => m.ClientDashboardComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['client'] }
  },
  {
    path: 'client/project-management',
    loadComponent: () => import('./client/project-management/project-management.component').then(m => m.ProjectManagementComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['client'] }
  },
  {
    path: 'client/audit-monitoring',
    loadComponent: () => import('./client/client-audit-monitoring/client-audit-monitoring.component').then(m => m.ClientAuditMonitoringComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['client'] }
  },
  {
    path: 'client/payment',
    loadComponent: () => import('./client/payment/payment.component').then(m => m.PaymentComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['client'] }
  },
  {
    path: 'client/profile',
    loadComponent: () => import('./client/profile/profile.component').then(m => m.ProfileComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['client'] }
  },
  {
    path: 'client/project-overview',
    loadComponent: () => import('./client/project-overview/project-overview.component').then(m => m.ProjectOverviewComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['client'] }
  },
  {
    path: 'client/project-creation',
    loadComponent: () => import('./client/project-creation/project-creation.component').then(m => m.ProjectCreationComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['client'] }
  },
  {
    path: 'client/project-details/:id',
    loadComponent: () => import('./client/project-details/project-details.component').then(m => m.ProjectDetailsComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['client'] }
  },
  {
    path: 'auditor',
    redirectTo: 'auditor/dashboard',
    pathMatch: 'full'
  },
  {
    path: 'auditor/dashboard',
    loadComponent: () => import('./auditor/dashboard/auditor-dashboard.component').then(m => m.AuditDashboardComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['auditor'] }
  },
  {
    path: 'auditor/project-review',
    loadComponent: () => import('./auditor/project-review/project-review.component').then(m => m.ProjectReviewComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['auditor'] }
  },
  {
    path: 'auditor/contractor-management',
    loadComponent: () => import('./auditor/contractor-management/contractor-management.component').then(m => m.ContractorManagementComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['auditor'] }
  },
  {
    path: 'auditor/audit-monitoring',
    loadComponent: () => import('./auditor/audit-monitoring/audit-monitoring.component').then(m => m.AuditMonitoringComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['auditor'] }
  },
  {
    path: 'auditor/submission',
    loadComponent: () => import('./auditor/submission/submission.component').then(m => m.SubmissionComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['auditor'] }
  },
  {
    path: 'auditor/communication',
    loadComponent: () => import('./auditor/communication/communication.component').then(m => m.CommunicationComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['auditor'] }
  },
  {
    path: 'auditor/site-visit/:id',
    loadComponent: () => import('./auditor/site-visit/site-visit.component').then(m => m.SiteVisitComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['auditor'] }
  },
  {
    path: 'contractor',
    redirectTo: 'contractor/dashboard',
    pathMatch: 'full'
  },
  {
    path: 'contractor/dashboard',
    loadComponent: () => import('./contractor/dashboard/contractor-dashboard.component').then(m => m.ContractorDashboardComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['contractor'] }
  },
  {
    path: 'contractor/project-acceptance',
    loadComponent: () => import('./contractor/project-acceptance/project-acceptance.component').then(m => m.ProjectAcceptanceComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['contractor'] }
  },
  {
    path: 'contractor/work-progress',
    loadComponent: () => import('./contractor/work-progress/work-progress.component').then(m => m.WorkProgressComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['contractor'] }
  },
  {
    path: 'contractor/communication',
    loadComponent: () => import('./contractor/communication/communication.component').then(m => m.ContractorCommunicationComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['contractor'] }
  },
  {
    path: 'contractor/payment',
    loadComponent: () => import('./contractor/payment/payment.component').then(m => m.PaymentComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['contractor'] }
  },
  { path: '**', redirectTo: '/login', pathMatch: 'full' }
];