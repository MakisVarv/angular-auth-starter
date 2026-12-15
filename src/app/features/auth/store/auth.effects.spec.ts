import { HttpErrorResponse } from '@angular/common/http';
import { Actions } from '@ngrx/effects';
import { Action } from '@ngrx/store';
import { Observable, of, Subject, Subscription, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { logoutEffect, restoreSessionEffect } from './auth.effects';
import {
  logoutFailed,
  logoutRequested,
  logoutSucceeded,
  restoreSessionFailed,
  restoreSessionRequested,
  restoreSessionSucceeded,
} from './auth.actions';
import { Auth } from '../services/auth';
import { Token } from '../services/token';
import { TokenRefresh } from '../services/token-refresh';
import { User } from '../../users/types';
import { RefreshTokenResponse } from '../types';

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
  describe('restoreSessionEffect', () => {
    let actions$: Subject<Action>;
    let tokenService: Token;
    let subscription: Subscription;

    const refreshAccessToken = vi.fn<() => Observable<RefreshTokenResponse | null>>();

    const getCurrentUser = vi.fn<() => Observable<User>>();

    const emittedAction = vi.fn();

    const user: User = {
      id: 'user-1',
      email: 'user@example.com',
      first_name: 'Test',
      last_name: 'User',
      phone: null,
      is_active: true,
      role: {
        id: 'role-1',
        name: 'User',
        description: 'Default user role',
        level: 1,
        permissions: [],
      },
    };

    beforeEach(() => {
      actions$ = new Subject<Action>();
      tokenService = new Token();

      refreshAccessToken.mockReset();
      getCurrentUser.mockReset();
      emittedAction.mockReset();

      refreshAccessToken.mockReturnValue(
        of({
          access_token: 'restored-access-token',
        }),
      );

      getCurrentUser.mockReturnValue(of(user));

      const authService = {
        getCurrentUser,
      } as unknown as Auth;

      const tokenRefresh = {
        refreshAccessToken,
      } as unknown as TokenRefresh;

      subscription = restoreSessionEffect(
        new Actions(actions$),
        tokenRefresh,
        tokenService,
        authService,
      ).subscribe(emittedAction);
    });

    afterEach(() => {
      subscription.unsubscribe();
      actions$.complete();
    });

    it('should restore the session and retrieve the current user', () => {
      const originalGeneration = tokenService.getSessionGeneration();

      expect(tokenService.getToken()).toBeNull();

      actions$.next(restoreSessionRequested());

      expect(refreshAccessToken).toHaveBeenCalledTimes(1);
      expect(getCurrentUser).toHaveBeenCalledTimes(1);

      expect(tokenService.getToken()).toBe('restored-access-token');

      expect(tokenService.getSessionGeneration()).toBe(originalGeneration + 1);

      expect(emittedAction).toHaveBeenCalledExactlyOnceWith(restoreSessionSucceeded({ user }));
    });

    it('should fail restoration when no refresh token is available', () => {
      refreshAccessToken.mockReturnValue(of(null));

      actions$.next(restoreSessionRequested());

      expect(refreshAccessToken).toHaveBeenCalledTimes(1);
      expect(getCurrentUser).not.toHaveBeenCalled();

      expect(tokenService.getToken()).toBeNull();

      expect(emittedAction).toHaveBeenCalledExactlyOnceWith(restoreSessionFailed());
    });

    it('should fail restoration when the refresh request fails', () => {
      refreshAccessToken.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 401,
              statusText: 'Unauthorized',
            }),
        ),
      );

      actions$.next(restoreSessionRequested());

      expect(refreshAccessToken).toHaveBeenCalledTimes(1);
      expect(getCurrentUser).not.toHaveBeenCalled();

      expect(tokenService.getToken()).toBeNull();

      expect(emittedAction).toHaveBeenCalledExactlyOnceWith(restoreSessionFailed());
    });

    it('should clear the restored token when retrieving the current user fails', () => {
      getCurrentUser.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 500,
              statusText: 'Internal Server Error',
            }),
        ),
      );

      actions$.next(restoreSessionRequested());

      expect(refreshAccessToken).toHaveBeenCalledTimes(1);
      expect(getCurrentUser).toHaveBeenCalledTimes(1);

      expect(tokenService.getToken()).toBeNull();

      expect(emittedAction).toHaveBeenCalledExactlyOnceWith(restoreSessionFailed());
    });

    it('should not restore a session after it has been invalidated', () => {
      const refreshSubject = new Subject<RefreshTokenResponse>();

      refreshAccessToken.mockReturnValue(refreshSubject);

      actions$.next(restoreSessionRequested());

      expect(refreshAccessToken).toHaveBeenCalledTimes(1);
      expect(getCurrentUser).not.toHaveBeenCalled();

      // Invalidate the session while restoration is pending.
      tokenService.clearToken();

      const invalidatedGeneration = tokenService.getSessionGeneration();

      // Simulate the delayed refresh response.
      refreshSubject.next({
        access_token: 'stale-access-token',
      });

      refreshSubject.complete();

      expect(tokenService.getToken()).toBeNull();

      expect(tokenService.getSessionGeneration()).toBe(invalidatedGeneration);

      expect(getCurrentUser).not.toHaveBeenCalled();
      expect(emittedAction).not.toHaveBeenCalled();
    });

    it('should not emit a stale user response after a newer session starts', () => {
      const userSubject = new Subject<User>();

      getCurrentUser.mockReturnValue(userSubject);

      actions$.next(restoreSessionRequested());

      expect(getCurrentUser).toHaveBeenCalledTimes(1);

      expect(tokenService.getToken()).toBe('restored-access-token');

      // Establish a newer session while the user request is pending.
      tokenService.clearToken();
      tokenService.startSession('new-login-token');

      const newSessionGeneration = tokenService.getSessionGeneration();

      // Simulate the delayed user response.
      userSubject.next(user);
      userSubject.complete();

      expect(tokenService.getToken()).toBe('new-login-token');

      expect(tokenService.getSessionGeneration()).toBe(newSessionGeneration);

      expect(emittedAction).not.toHaveBeenCalled();
    });

    it('should not invalidate a newer session when an older restoration fails', () => {
      const userSubject = new Subject<User>();

      getCurrentUser.mockReturnValue(userSubject);

      actions$.next(restoreSessionRequested());

      expect(getCurrentUser).toHaveBeenCalledTimes(1);

      expect(tokenService.getToken()).toBe('restored-access-token');

      // Establish a newer session.
      tokenService.clearToken();
      tokenService.startSession('new-login-token');

      const newSessionGeneration = tokenService.getSessionGeneration();

      // Simulate a delayed failure from the previous session.
      userSubject.error(
        new HttpErrorResponse({
          status: 401,
          statusText: 'Unauthorized',
        }),
      );

      expect(tokenService.getToken()).toBe('new-login-token');

      expect(tokenService.getSessionGeneration()).toBe(newSessionGeneration);

      expect(emittedAction).not.toHaveBeenCalled();
    });
  });
});
