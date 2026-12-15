import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideState, provideStore } from '@ngrx/store';
import { authReducer } from './features/auth/store/auth.reducer';
import { provideEffects } from '@ngrx/effects';
import {
  changeEmailFailToastEffect,
  changeEmailSuccessToastEffect,
  changePasswordFailToastEffect,
  changePasswordSuccessToastEffect,
  forgotPasswordEffect,
  forgotPasswordFailToastEffect,
  loginFailToastEffect,
  loginSuccessNavigationEffect,
  logoutAllEffect,
  logoutAllFailToastEffect,
  logoutAllSuccessToastEffect,
  logoutEffect,
  logoutSuccessNavigationEffect,
  registerFailToastEffect,
  registerSuccessToastEffect,
  resetPasswordEffect,
  resetPasswordFailToastEffect,
  resetPasswordSuccessNavigationEffect,
  resetPasswordSuccessToastEffect,
  restoreSessionEffect,
  securityOperationSuccessEffect,
  sessionExpiredNavigationEffect,
  sessionInvalidatedEffect,
  updateProfileEffect,
  updateProfileFailToastEffect,
  updateProfileSuccessToastEffect,
} from './features/auth/store/auth.effects';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './features/auth/interceptors/auth-interceptor';
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideRouter(routes),
    provideStore(),
    provideState('auth', authReducer),
    provideEffects({
      logoutEffect,
      restoreSessionEffect,
      loginFailToastEffect,
      updateProfileEffect,

      sessionInvalidatedEffect,
      changeEmailFailToastEffect,
      changeEmailSuccessToastEffect,
      logoutAllEffect,
      logoutAllFailToastEffect,
      logoutAllSuccessToastEffect,
      changePasswordFailToastEffect,
      changePasswordSuccessToastEffect,
      registerSuccessToastEffect,
      loginSuccessNavigationEffect,
      forgotPasswordEffect,
      forgotPasswordFailToastEffect,
      resetPasswordEffect,
      resetPasswordFailToastEffect,
      resetPasswordSuccessToastEffect,
      resetPasswordSuccessNavigationEffect,
      logoutSuccessNavigationEffect,
      sessionExpiredNavigationEffect,
      registerFailToastEffect,
      updateProfileFailToastEffect,
      updateProfileSuccessToastEffect,
      securityOperationSuccessEffect,
    }),
  ],
};
