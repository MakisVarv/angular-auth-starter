import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Register } from './features/auth/pages/register/register';
import { NotFound } from './pages/not-found/not-found';
import { ChangeEmail } from './features/auth/pages/change-email/change-email';
import { Profile } from './features/auth/pages/profile/profile';
import { ChangePassword } from './features/auth/pages/change-password/change-password';
import { LogoutAll } from './features/auth/pages/logout-all/logout-all';
import { ResetPassword } from './features/auth/pages/reset-password/reset-password';
import { ForgotPassword } from './features/auth/pages/forgot-password/forgot-password';
import { authGuard } from './features/auth/guards/auth-guard';
import { guestGuard } from './features/auth/guards/guest-guard';
import { Dashboard } from './features/dashboard/dashboard/dashboard';
import { permissionGuard } from './features/auth/guards/permission-guard';
import { MainLayout } from './layouts/main-layout/main-layout';
import { AuthLayout } from './layouts/auth-layout/auth-layout';
import { AdminLayout } from './layouts/admin-layout/admin-layout';
import { Login } from './features/auth/pages/login/login';
import { SecurityPageLayout } from './features/auth/layouts/security-page-layout/security-page-layout';
import { Users } from './features/users/pages/users/users';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      { path: '', component: Home },
      { path: 'profile', component: Profile, canActivate: [authGuard] },
      {
        path: '',
        component: AdminLayout,
        children: [
          {
            path: 'dashboard',
            component: Dashboard,
            canActivate: [permissionGuard(['dashboard.read'])],
          },
          {
            path: 'users',
            component: Users,
            canActivate: [permissionGuard(['user.read'])],
          },
        ],
      },
      {
        path: '',
        component: SecurityPageLayout,
        children: [
          { path: 'change-email', component: ChangeEmail, canActivate: [authGuard] },
          { path: 'change-password', component: ChangePassword, canActivate: [authGuard] },
          { path: 'logout-all', component: LogoutAll, canActivate: [authGuard] },
        ],
      },
    ],
  },
  {
    path: '',
    component: AuthLayout,
    children: [
      { path: 'login', component: Login, canActivate: [guestGuard] },
      { path: 'register', component: Register, canActivate: [guestGuard] },
      { path: 'forgot-password', component: ForgotPassword, canActivate: [guestGuard] },
      { path: 'reset-password', component: ResetPassword, canActivate: [guestGuard] },
    ],
  },
  { path: '**', component: NotFound },
];
