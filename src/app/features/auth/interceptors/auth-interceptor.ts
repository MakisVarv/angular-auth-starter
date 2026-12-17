import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Token } from '../services/token';
import { inject } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { catchError, switchMap, throwError } from 'rxjs';
import { TokenRefresh } from '../services/token-refresh';
import { Store } from '@ngrx/store';
import { sessionExpired } from '../store/auth.actions';
import { selectIsLoggingOut } from '../store/auth.selectors';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenService = inject(Token);
  const token = tokenService.getToken();
  const tokenRefresh = inject(TokenRefresh);
  const store = inject(Store);
  // Capture the session context of the original request.
  const sessionGeneration = tokenService.getSessionGeneration();
  const isLoggingOut = store.selectSignal(selectIsLoggingOut);

  // Prevent stale failures from clearing a newer session.
  function clearSession() {
    if (
      tokenService.getToken() === null ||
      tokenService.getSessionGeneration() !== sessionGeneration
    ) {
      return;
    }

    tokenService.clearToken();
    store.dispatch(sessionExpired());
  }

  if (!req.url.startsWith(`${environment.apiUrl}/`)) {
    return next(req);
  }

  if (
    req.url === `${environment.apiUrl}/auth/refresh` ||
    req.url === `${environment.apiUrl}/auth/logout`
  ) {
    return next(req);
  }

  if (req.headers.has('Authorization')) {
    return next(req);
  }

  if (!token) {
    return next(req);
  }

  const authReq = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        error.error?.code === 'access_token_expired'
      ) {
        // Prevent new refresh operations during logout.
        if (isLoggingOut()) {
          return throwError(() => error);
        }

        const currentToken = tokenService.getToken();
        // Prevent outdated requests from refreshing a newer session.
        if (currentToken === null || tokenService.getSessionGeneration() !== sessionGeneration) {
          return throwError(() => error);
        }
        // Reuse a token already refreshed by another request.
        if (currentToken !== token) {
          const retryReq = req.clone({
            setHeaders: {
              Authorization: `Bearer ${currentToken}`,
            },
          });

          return next(retryReq);
        }

        return tokenRefresh.refreshAccessToken().pipe(
          catchError((refreshError: unknown) => {
            if (refreshError instanceof HttpErrorResponse && refreshError.status === 401) {
              clearSession();
            }

            return throwError(() => refreshError);
          }),
          switchMap((response) => {
            // Reject refresh results if the session changed while waiting.
            if (
              tokenService.getToken() === null ||
              tokenService.getSessionGeneration() !== sessionGeneration
            ) {
              return throwError(() => error);
            }

            if (response === null) {
              clearSession();
              return throwError(() => error);
            } else {
              const newToken = response.access_token;
              tokenService.setToken(newToken);

              const retryReq = req.clone({
                setHeaders: {
                  Authorization: `Bearer ${newToken}`,
                },
              });

              return next(retryReq);
            }
          }),
        );
      }

      return throwError(() => error);
    }),
  );
};
