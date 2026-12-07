import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideState, provideStore } from '@ngrx/store';
import { authReducer } from './features/auth/store/auth.reducer';
import { provideEffects } from '@ngrx/effects';
import {
  changeEmailEffect,
  changeEmailFailToastEffect,
  changeEmailSuccessToastEffect,
  changePasswordEffect,
  changePasswordFailToastEffect,
  changePasswordSuccessToastEffect,
  forgotPasswordEffect,
  forgotPasswordFailToastEffect,
  loginEffect,
  loginFailToastEffect,
  loginSuccessNavigationEffect,
  logoutAllEffect,
  logoutAllFailToastEffect,
  logoutAllSuccessToastEffect,
  logoutEffect,
  logoutSuccessNavigationEffect,
  registerEffect,
  registerFailToastEffect,
  registerSuccessToastEffect,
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
      loginEffect,
      registerEffect,
      logoutEffect,
      restoreSessionEffect,
      loginFailToastEffect,
      updateProfileEffect,
      changeEmailEffect,
      sessionInvalidatedEffect,
      changeEmailFailToastEffect,
      changeEmailSuccessToastEffect,
      changePasswordEffect,
      logoutAllEffect,
      logoutAllFailToastEffect,
      logoutAllSuccessToastEffect,
      changePasswordFailToastEffect,
      changePasswordSuccessToastEffect,
      registerSuccessToastEffect,
      loginSuccessNavigationEffect,
      forgotPasswordEffect,
      forgotPasswordFailToastEffect,
      logoutSuccessNavigationEffect,
      sessionExpiredNavigationEffect,
      registerFailToastEffect,
      updateProfileFailToastEffect,
      updateProfileSuccessToastEffect,
      securityOperationSuccessEffect,
    }),
  ],
};
