import { HttpErrorResponse } from '@angular/common/http';
import { Actions } from '@ngrx/effects';
import { Action } from '@ngrx/store';
import { Observable, of, Subject, Subscription, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { logoutEffect } from './auth.effects';
import { logoutFailed, logoutRequested, logoutSucceeded } from './auth.actions';
import { Auth } from '../services/auth';
import { Token } from '../services/token';
import { TokenRefresh } from '../services/token-refresh';

describe('logoutEffect', () => {
  let actions$: Subject<Action>;
  let tokenService: Token;
  let subscription: Subscription;

  const logout = vi.fn<() => Observable<void>>();

  const waitForActiveRefresh = vi.fn<() => Observable<void>>();

  const emittedAction = vi.fn();

  beforeEach(() => {
    actions$ = new Subject<Action>();
    tokenService = new Token();

    tokenService.startSession('old-access-token');

    logout.mockReset();
    waitForActiveRefresh.mockReset();
    emittedAction.mockReset();

    logout.mockReturnValue(of(undefined));
    waitForActiveRefresh.mockReturnValue(of(undefined));

    const authService = {
      logout,
    } as unknown as Auth;

    const tokenRefresh = {
      waitForActiveRefresh,
    } as unknown as TokenRefresh;

    subscription = logoutEffect(
      new Actions(actions$),
      tokenService,
      tokenRefresh,
      authService,
    ).subscribe(emittedAction);
  });

  afterEach(() => {
    subscription.unsubscribe();
    actions$.complete();
  });

  it('should clear the access token and invalidate the session on successful logout', () => {
    const originalGeneration = tokenService.getSessionGeneration();

    actions$.next(logoutRequested());

    expect(waitForActiveRefresh).toHaveBeenCalledTimes(1);
    expect(logout).toHaveBeenCalledTimes(1);

    expect(tokenService.getToken()).toBeNull();

    expect(tokenService.getSessionGeneration()).toBe(originalGeneration + 1);

    expect(emittedAction).toHaveBeenCalledExactlyOnceWith(logoutSucceeded());
  });

  it('should preserve the current session when logout fails', () => {
    const originalGeneration = tokenService.getSessionGeneration();

    logout.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 500,
            statusText: 'Internal Server Error',
          }),
      ),
    );

    actions$.next(logoutRequested());

    expect(logout).toHaveBeenCalledTimes(1);

    expect(tokenService.getToken()).toBe('old-access-token');

    expect(tokenService.getSessionGeneration()).toBe(originalGeneration);

    expect(emittedAction).toHaveBeenCalledExactlyOnceWith(
      logoutFailed({
        message: 'A server error occurred. Please try again later.',
      }),
    );
  });

  it('should wait for an active refresh before initiating logout', () => {
    const refreshSubject = new Subject<void>();

    waitForActiveRefresh.mockReturnValue(refreshSubject);

    const originalGeneration = tokenService.getSessionGeneration();

    actions$.next(logoutRequested());

    expect(waitForActiveRefresh).toHaveBeenCalledTimes(1);
    expect(logout).not.toHaveBeenCalled();
    expect(emittedAction).not.toHaveBeenCalled();

    expect(tokenService.getToken()).toBe('old-access-token');

    expect(tokenService.getSessionGeneration()).toBe(originalGeneration);

    // Simulate token rotation during the active refresh.
    tokenService.setToken('refreshed-access-token');

    // Simulate completion of the refresh waiting operation.
    refreshSubject.next(undefined);
    refreshSubject.complete();

    expect(logout).toHaveBeenCalledTimes(1);

    expect(tokenService.getToken()).toBeNull();

    expect(tokenService.getSessionGeneration()).toBe(originalGeneration + 1);

    expect(emittedAction).toHaveBeenCalledExactlyOnceWith(logoutSucceeded());
  });

  it('should ignore repeated logout requests while logout is pending', () => {
    const logoutSubject = new Subject<void>();

    logout.mockReturnValue(logoutSubject);

    actions$.next(logoutRequested());
    actions$.next(logoutRequested());
    actions$.next(logoutRequested());

    expect(waitForActiveRefresh).toHaveBeenCalledTimes(1);
    expect(logout).toHaveBeenCalledTimes(1);

    expect(emittedAction).not.toHaveBeenCalled();
    expect(tokenService.getToken()).toBe('old-access-token');

    logoutSubject.next(undefined);
    logoutSubject.complete();

    expect(tokenService.getToken()).toBeNull();

    expect(emittedAction).toHaveBeenCalledExactlyOnceWith(logoutSucceeded());
  });

  it('should not invalidate a newer session when an older logout completes', () => {
    const logoutSubject = new Subject<void>();

    logout.mockReturnValue(logoutSubject);

    actions$.next(logoutRequested());

    expect(logout).toHaveBeenCalledTimes(1);

    // Invalidate the previous session and establish a new one.
    tokenService.clearToken();
    tokenService.startSession('new-login-token');

    const newSessionGeneration = tokenService.getSessionGeneration();

    // Simulate the delayed response from the previous session.
    logoutSubject.next(undefined);
    logoutSubject.complete();

    expect(tokenService.getToken()).toBe('new-login-token');

    expect(tokenService.getSessionGeneration()).toBe(newSessionGeneration);

    expect(emittedAction).not.toHaveBeenCalled();
  });
});
