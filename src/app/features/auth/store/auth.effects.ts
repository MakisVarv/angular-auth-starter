import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, EMPTY, exhaustMap, map, of, switchMap } from 'rxjs';
import { toast } from 'ngx-sonner';
import { tap } from 'rxjs';
import { Auth } from '../services/auth';
import {
  changeEmailFailed,
  changeEmailRequested,
  changeEmailSucceeded,
  changePasswordFailed,
  changePasswordRequested,
  changePasswordSucceeded,
  forgotPasswordFailed,
  forgotPasswordRequested,
  forgotPasswordSucceeded,
  loginFailed,
  loginRequested,
  loginSucceeded,
  logoutAllFailed,
  logoutAllRequested,
  logoutAllSucceeded,
  logoutFailed,
  logoutRequested,
  logoutSucceeded,
  registerFailed,
  registerRequested,
  registerSucceeded,
  resetPasswordFailed,
  resetPasswordRequested,
  resetPasswordSucceeded,
  restoreSessionFailed,
  restoreSessionRequested,
  restoreSessionSucceeded,
  sessionExpired,
  sessionInvalidated,
  updateProfileFailed,
  updateProfileRequested,
  updateProfileSucceeded,
} from './auth.actions';
import { Token } from '../services/token';
import { TokenRefresh } from '../services/token-refresh';
import { Router } from '@angular/router';
import { getAuthenticatedDestination } from '../navigation';
import { getApiErrorMessage } from '../../../shared/api/api-error.utils';

export const sessionInvalidatedEffect = createEffect(
  (actions$ = inject(Actions), tokenService = inject(Token)) =>
    actions$.pipe(
      ofType(sessionInvalidated),
      tap(() => tokenService.clearToken()),
    ),
  { functional: true, dispatch: false },
);
export const restoreSessionEffect = createEffect(
  (
    actions$ = inject(Actions),
    tokenRefresh = inject(TokenRefresh),
    tokenService = inject(Token),
    authService = inject(Auth),
  ) =>
    actions$.pipe(
      ofType(restoreSessionRequested),
      exhaustMap(() => {
        let sessionGeneration = tokenService.getSessionGeneration();
        return tokenRefresh.refreshAccessToken().pipe(
          switchMap((response) => {
            if (tokenService.getSessionGeneration() !== sessionGeneration) {
              return EMPTY;
            }
            if (response === null) {
              tokenService.clearToken();
              return of(restoreSessionFailed());
            }

            tokenService.startSession(response.access_token);
            sessionGeneration = tokenService.getSessionGeneration();
            return authService.getCurrentUser().pipe(
              switchMap((user) => {
                if (tokenService.getSessionGeneration() !== sessionGeneration) {
                  return EMPTY;
                }

                return of(restoreSessionSucceeded({ user }));
              }),
            );
          }),
          catchError(() => {
            if (tokenService.getSessionGeneration() !== sessionGeneration) {
              return EMPTY;
            }

            tokenService.clearToken();
            return of(restoreSessionFailed());
          }),
        );
      }),
    ),
  { functional: true },
);
export const securityOperationSuccessEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(changeEmailSucceeded, changePasswordSucceeded, logoutAllSucceeded),
      map(() => sessionInvalidated()),
    ),
  { functional: true },
);
export const sessionExpiredNavigationEffect = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(sessionExpired, sessionInvalidated),
      tap(() => {
        router.navigateByUrl('/login');
      }),
    ),
  { functional: true, dispatch: false },
);

export const loginEffect = createEffect(
  (actions$ = inject(Actions), authService = inject(Auth), tokenService = inject(Token)) =>
    actions$.pipe(
      ofType(loginRequested),

      exhaustMap(({ credentials }) =>
        authService.login(credentials).pipe(
          tap((response) => {
            tokenService.startSession(response.access_token);
          }),
          map((response) => loginSucceeded({ user: response.user })),

          catchError((error) => {
            const message = getApiErrorMessage(error);
            return of(loginFailed({ message }));
          }),
        ),
      ),
    ),
  { functional: true },
);
export const loginSuccessNavigationEffect = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(loginSucceeded),
      tap((action) => {
        const authenticatedDestination = getAuthenticatedDestination(action.user);
        router.navigateByUrl(authenticatedDestination);
      }),
    ),
  { functional: true, dispatch: false },
);
export const loginFailToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(loginFailed),
      tap(({ message }) => {
        toast.error(message);
      }),
    ),
  { functional: true, dispatch: false },
);
export const registerEffect = createEffect(
  (actions$ = inject(Actions), authService = inject(Auth)) =>
    actions$.pipe(
      ofType(registerRequested),

      exhaustMap(({ credentials }) =>
        authService.register(credentials).pipe(
          map((response) => registerSucceeded({ user: response })),
          catchError((error) => {
            const message = getApiErrorMessage(error);
            return of(registerFailed({ message }));
          }),
        ),
      ),
    ),
  { functional: true },
);
export const registerSuccessToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(registerSucceeded),
      tap(() => {
        toast.success('Registration successful!');
      }),
    ),
  { functional: true, dispatch: false },
);
export const registerFailToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(registerFailed),
      tap(({ message }) => {
        toast.error(message);
      }),
    ),
  { functional: true, dispatch: false },
);
export const logoutEffect = createEffect(
  (
    actions$ = inject(Actions),
    tokenService = inject(Token),
    tokenRefresh = inject(TokenRefresh),
    authService = inject(Auth),
  ) =>
    actions$.pipe(
      ofType(logoutRequested),
      exhaustMap(() => {
        const sessionGeneration = tokenService.getSessionGeneration();
        return tokenRefresh.waitForActiveRefresh().pipe(
          switchMap(() => {
            if (tokenService.getSessionGeneration() !== sessionGeneration) {
              return EMPTY;
            }
            return authService.logout().pipe(
              switchMap(() => {
                if (tokenService.getSessionGeneration() !== sessionGeneration) {
                  return EMPTY;
                }

                tokenService.clearToken();
                return of(logoutSucceeded());
              }),
              catchError((error) => {
                if (tokenService.getSessionGeneration() !== sessionGeneration) {
                  return EMPTY;
                }

                const message = getApiErrorMessage(error);
                return of(logoutFailed({ message }));
              }),
            );
          }),
        );
      }),
    ),
  { functional: true },
);
export const logoutSuccessNavigationEffect = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(logoutSucceeded),
      tap(() => {
        router.navigateByUrl('/login');
      }),
    ),
  { functional: true, dispatch: false },
);

export const logoutFailToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(logoutFailed),
      tap(({ message }) => {
        toast.error(message);
      }),
    ),
  { functional: true, dispatch: false },
);
export const logoutAllEffect = createEffect(
  (actions$ = inject(Actions), authService = inject(Auth)) =>
    actions$.pipe(
      ofType(logoutAllRequested),
      exhaustMap(({ current_password }) =>
        authService.reauthenticate(current_password).pipe(
          switchMap((response) => authService.logoutAll(response.access_token)),
          map(() => logoutAllSucceeded()),
          catchError((error) => {
            const message = getApiErrorMessage(error);
            return of(logoutAllFailed({ message }));
          }),
        ),
      ),
    ),
  { functional: true },
);
export const logoutAllFailToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(logoutAllFailed),
      tap(({ message }) => {
        toast.error(message);
      }),
    ),
  { functional: true, dispatch: false },
);
export const logoutAllSuccessToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(logoutAllSucceeded),
      tap(() => {
        toast.success('Logged out from all sessions successfully!');
      }),
    ),
  { functional: true, dispatch: false },
);

export const updateProfileEffect = createEffect(
  (actions$ = inject(Actions), authService = inject(Auth)) =>
    actions$.pipe(
      ofType(updateProfileRequested),

      exhaustMap(({ data }) =>
        authService.updateProfile(data).pipe(
          map((response) => updateProfileSucceeded({ user: response })),

          catchError((error) => {
            const message = getApiErrorMessage(error);
            return of(updateProfileFailed({ message }));
          }),
        ),
      ),
    ),
  { functional: true },
);
export const updateProfileFailToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(updateProfileFailed),
      tap(({ message }) => {
        toast.error(message);
      }),
    ),
  { functional: true, dispatch: false },
);
export const updateProfileSuccessToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(updateProfileSucceeded),
      tap(() => {
        toast.success('Profile updated successfully!');
      }),
    ),
  { functional: true, dispatch: false },
);

export const changeEmailEffect = createEffect(
  (actions$ = inject(Actions), authService = inject(Auth)) =>
    actions$.pipe(
      ofType(changeEmailRequested),
      exhaustMap(({ data }) =>
        authService.reauthenticate(data.current_password).pipe(
          switchMap((response) => authService.changeEmail(response.access_token, data.email)),
          map((response) => changeEmailSucceeded({ message: response.message })),
          catchError((error) => {
            const message = getApiErrorMessage(error);
            return of(changeEmailFailed({ message }));
          }),
        ),
      ),
    ),
  { functional: true },
);
export const changeEmailFailToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(changeEmailFailed),
      tap(({ message }) => {
        toast.error(message);
      }),
    ),
  { functional: true, dispatch: false },
);
export const changeEmailSuccessToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(changeEmailSucceeded),
      tap(() => {
        toast.success('Email changed successfully!');
      }),
    ),
  { functional: true, dispatch: false },
);

export const changePasswordEffect = createEffect(
  (actions$ = inject(Actions), authService = inject(Auth)) =>
    actions$.pipe(
      ofType(changePasswordRequested),
      exhaustMap(({ data }) =>
        authService.reauthenticate(data.current_password).pipe(
          switchMap((response) =>
            authService.changePassword(response.access_token, data.new_password),
          ),
          map((response) => changePasswordSucceeded({ message: response.message })),
          catchError((error) => {
            const message = getApiErrorMessage(error);
            return of(changePasswordFailed({ message }));
          }),
        ),
      ),
    ),
  { functional: true },
);

export const changePasswordFailToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(changePasswordFailed),
      tap(({ message }) => {
        toast.error(message);
      }),
    ),
  { functional: true, dispatch: false },
);
export const changePasswordSuccessToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(changePasswordSucceeded),
      tap(() => {
        toast.success('Password changed successfully!');
      }),
    ),
  { functional: true, dispatch: false },
);

export const forgotPasswordEffect = createEffect(
  (actions$ = inject(Actions), authService = inject(Auth)) =>
    actions$.pipe(
      ofType(forgotPasswordRequested),
      exhaustMap(({ email }) =>
        authService.forgotPassword(email).pipe(
          map((response) => forgotPasswordSucceeded(response)),
          catchError((error) => {
            let message = 'Unable to send password reset instructions. Please try again.';
            if (error instanceof HttpErrorResponse) {
              if (
                error.status === 0 ||
                error.status === 429 ||
                (error.status >= 500 && error.status < 600)
              ) {
                message = getApiErrorMessage(error);
              }
            }
            return of(forgotPasswordFailed({ message }));
          }),
        ),
      ),
    ),
  { functional: true },
);
export const forgotPasswordFailToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(forgotPasswordFailed),
      tap(({ message }) => {
        toast.error(message);
      }),
    ),
  { functional: true, dispatch: false },
);
export const resetPasswordEffect = createEffect(
  (actions$ = inject(Actions), authService = inject(Auth)) =>
    actions$.pipe(
      ofType(resetPasswordRequested),
      exhaustMap(({ data }) =>
        authService.resetPassword(data.token, data.new_password).pipe(
          map((response) => resetPasswordSucceeded(response)),
          catchError((error) => {
            const message = getApiErrorMessage(error);
            return of(resetPasswordFailed({ message }));
          }),
        ),
      ),
    ),
  { functional: true },
);
export const resetPasswordFailToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(resetPasswordFailed),
      tap(({ message }) => {
        toast.error(message);
      }),
    ),
  { functional: true, dispatch: false },
);
export const resetPasswordSuccessToastEffect = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(resetPasswordSucceeded),
      tap(({ message }) => {
        toast.success(message);
      }),
    ),
  { functional: true, dispatch: false },
);
export const resetPasswordSuccessNavigationEffect = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(resetPasswordSucceeded),
      tap(() => {
        router.navigate(['/login'], { replaceUrl: true });
      }),
    ),
  { functional: true, dispatch: false },
);
