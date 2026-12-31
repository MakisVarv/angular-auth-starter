import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { NotFound } from './pages/not-found/not-found';
import { MainLayout } from './layouts/main-layout/main-layout';
import { authGuard } from './features/auth/guards/auth-guard';
import { guestGuard } from './features/auth/guards/guest-guard';
import { permissionGuard } from './features/auth/guards/permission-guard';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      {
        path: '',
        component: Home,
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/auth/pages/profile/profile').then((m) => m.Profile),
        canActivate: [authGuard],
      },
      {
        path: '',
        loadComponent: () =>
          import('./layouts/admin-layout/admin-layout').then((m) => m.AdminLayout),
        children: [
          {
            path: 'dashboard',
            loadComponent: () =>
              import('./features/dashboard/dashboard/dashboard').then((m) => m.Dashboard),
            canActivate: [permissionGuard(['dashboard.read'])],
          },
          {
            path: 'accessControl',
            loadComponent: () =>
              import('./features/access-control/pages/access-management/access-management').then(
                (m) => m.AccessManagement,
              ),
            canActivate: [permissionGuard(['role.read'])],
          },
          {
            path: 'users',
            loadComponent: () => import('./features/users/pages/users/users').then((m) => m.Users),
            canActivate: [permissionGuard(['user.read'])],
          },
          {
            path: 'users/:userId',
            loadComponent: () =>
              import('./features/users/pages/user-details/user-details').then((m) => m.UserDetails),
            canActivate: [permissionGuard(['user.read'])],
          },
        ],
      },
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/layouts/security-page-layout/security-page-layout').then(
            (m) => m.SecurityPageLayout,
          ),
        children: [
          {
            path: 'change-email',
            loadComponent: () =>
              import('./features/auth/pages/change-email/change-email').then((m) => m.ChangeEmail),
            canActivate: [authGuard],
          },
          {
            path: 'change-password',
            loadComponent: () =>
              import('./features/auth/pages/change-password/change-password').then(
                (m) => m.ChangePassword,
              ),
            canActivate: [authGuard],
          },
          {
            path: 'logout-all',
            loadComponent: () =>
              import('./features/auth/pages/logout-all/logout-all').then((m) => m.LogoutAll),
            canActivate: [authGuard],
          },
        ],
      },
    ],
  },
  {
    path: '',
    loadComponent: () => import('./layouts/auth-layout/auth-layout').then((m) => m.AuthLayout),
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/pages/login/login').then((m) => m.Login),
        canActivate: [guestGuard],
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/pages/register/register').then((m) => m.Register),
        canActivate: [guestGuard],
      },
      {
        path: 'forgot-password',
        loadComponent: () =>
          import('./features/auth/pages/forgot-password/forgot-password').then(
            (m) => m.ForgotPassword,
          ),
        canActivate: [guestGuard],
      },
      {
        path: 'reset-password',
        loadComponent: () =>
          import('./features/auth/pages/reset-password/reset-password').then(
            (m) => m.ResetPassword,
          ),
        canActivate: [guestGuard],
      },
    ],
  },
  {
    path: '**',
    component: NotFound,
  },
];
