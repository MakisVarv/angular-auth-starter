import { HttpErrorResponse } from '@angular/common/http';
import { Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideState, provideStore, Store } from '@ngrx/store';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthFacade } from '../services/auth-facade';
import { Auth } from '../services/auth';
import { Token } from '../services/token';
import { authReducer } from '../store/auth.reducer';
import { AuthState } from '../store/auth.state';
import { selectAuthState } from '../store/auth.selectors';
import {
  loginRequested,
  loginSucceeded,
  loginFailed,
  changePasswordRequested,
  changePasswordSucceeded,
  changePasswordFailed,
} from '../store/auth.actions';
import { LoginCredentials, LoginResponse, ChangePasswordData } from '../types';
import { User } from '../../../shared/models/types';

describe('AuthFacade', () => {
  let facade: AuthFacade;
  let tokenService: Token;
  let store: Store;
  let state: Signal<AuthState>;

  const login = vi.fn<Auth['login']>();
  const reauthenticate = vi.fn<Auth['reauthenticate']>();
  const changePassword = vi.fn<Auth['changePassword']>();

  const credentials: LoginCredentials = {
    email: 'user@example.com',
    password: 'test-password',
  };

  const passwordData: ChangePasswordData = {
    current_password: 'old-password',
    new_password: 'new-password',
  };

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

  const loginResponse: LoginResponse = {
    access_token: 'access-token',
    user,
  };

  const serverError = new HttpErrorResponse({
    status: 500,
    statusText: 'Internal Server Error',
  });

  const serverErrorMessage = 'A server error occurred. Please try again later.';

  beforeEach(() => {
    login.mockReset();
    reauthenticate.mockReset();
    changePassword.mockReset();

    login.mockReturnValue(of(loginResponse));

    reauthenticate.mockReturnValue(of({ access_token: 'fresh-access-token' }));

    changePassword.mockReturnValue(of({ message: 'Password changed successfully.' }));

    TestBed.configureTestingModule({
      providers: [
        AuthFacade,
        Token,
        provideStore(),
        provideState('auth', authReducer),
        {
          provide: Auth,
          useValue: {
            login,
            reauthenticate,
            changePassword,
          },
        },
      ],
    });

    facade = TestBed.inject(AuthFacade);
    tokenService = TestBed.inject(Token);
    store = TestBed.inject(Store);

    state = store.selectSignal(selectAuthState);
  });

  describe('login', () => {
    it('should establish a session without dispatching credentials or tokens', () => {
      const dispatch = vi.spyOn(store, 'dispatch');
      const originalGeneration = tokenService.getSessionGeneration();

      facade.login(credentials);

      expect(login).toHaveBeenCalledExactlyOnceWith(credentials);

      expect(tokenService.getToken()).toBe('access-token');

      expect(tokenService.getSessionGeneration()).toBe(originalGeneration + 1);

      expect(state().user).toEqual(user);
      expect(state().status).toBe('authenticated');
      expect(state().isLoggingIn).toBe(false);

      expect(dispatch).toHaveBeenCalledTimes(2);

      expect(dispatch).toHaveBeenNthCalledWith(1, loginRequested());

      expect(dispatch).toHaveBeenNthCalledWith(2, loginSucceeded({ user }));
    });

    it('should handle login failure and reset the loading state', () => {
      const dispatch = vi.spyOn(store, 'dispatch');
      const originalGeneration = tokenService.getSessionGeneration();

      login.mockReturnValue(throwError(() => serverError));

      facade.login(credentials);

      expect(tokenService.getToken()).toBeNull();

      expect(tokenService.getSessionGeneration()).toBe(originalGeneration);

      expect(state().user).toBeNull();
      expect(state().status).toBe('unauthenticated');
      expect(state().isLoggingIn).toBe(false);

      expect(dispatch).toHaveBeenCalledTimes(2);

      expect(dispatch).toHaveBeenNthCalledWith(1, loginRequested());

      expect(dispatch).toHaveBeenNthCalledWith(2, loginFailed({ message: serverErrorMessage }));
    });

    it('should prevent duplicate login requests while login is pending', () => {
      const loginSubject = new Subject<LoginResponse>();

      login.mockReturnValue(loginSubject);

      facade.login(credentials);

      expect(state().isLoggingIn).toBe(true);
      expect(tokenService.getToken()).toBeNull();

      facade.login(credentials);
      facade.login(credentials);

      expect(login).toHaveBeenCalledTimes(1);

      loginSubject.next(loginResponse);
      loginSubject.complete();

      expect(state().isLoggingIn).toBe(false);
      expect(state().status).toBe('authenticated');
      expect(tokenService.getToken()).toBe('access-token');
    });
  });

  describe('changePassword', () => {
    beforeEach(() => {
      tokenService.startSession('existing-access-token');
      store.dispatch(loginSucceeded({ user }));
    });

    it('should reauthenticate before changing the password without exposing secrets in actions', () => {
      const dispatch = vi.spyOn(store, 'dispatch');

      const reauthenticationSubject = new Subject<{
        access_token: string;
      }>();

      reauthenticate.mockReturnValue(reauthenticationSubject);

      facade.changePassword(passwordData);

      expect(state().isChangingPassword).toBe(true);

      expect(reauthenticate).toHaveBeenCalledExactlyOnceWith(passwordData.current_password);

      expect(changePassword).not.toHaveBeenCalled();

      reauthenticationSubject.next({
        access_token: 'fresh-access-token',
      });

      reauthenticationSubject.complete();

      expect(changePassword).toHaveBeenCalledExactlyOnceWith(
        'fresh-access-token',
        passwordData.new_password,
      );

      expect(tokenService.getToken()).toBe('existing-access-token');

      expect(state().isChangingPassword).toBe(false);

      expect(dispatch).toHaveBeenCalledTimes(2);

      expect(dispatch).toHaveBeenNthCalledWith(1, changePasswordRequested());

      expect(dispatch).toHaveBeenNthCalledWith(
        2,
        changePasswordSucceeded({
          message: 'Password changed successfully.',
        }),
      );
    });

    it('should not change the password when reauthentication fails', () => {
      const dispatch = vi.spyOn(store, 'dispatch');

      reauthenticate.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 401,
              statusText: 'Unauthorized',
              error: {
                message: 'Invalid credentials.',
              },
            }),
        ),
      );

      facade.changePassword(passwordData);

      expect(reauthenticate).toHaveBeenCalledTimes(1);
      expect(changePassword).not.toHaveBeenCalled();

      expect(state().isChangingPassword).toBe(false);

      expect(tokenService.getToken()).toBe('existing-access-token');

      expect(dispatch).toHaveBeenCalledTimes(2);

      expect(dispatch).toHaveBeenNthCalledWith(
        2,
        changePasswordFailed({
          message: 'Invalid credentials.',
        }),
      );
    });

    it('should handle failure of the password change request', () => {
      const dispatch = vi.spyOn(store, 'dispatch');

      changePassword.mockReturnValue(throwError(() => serverError));

      facade.changePassword(passwordData);

      expect(reauthenticate).toHaveBeenCalledTimes(1);
      expect(changePassword).toHaveBeenCalledTimes(1);

      expect(state().isChangingPassword).toBe(false);

      expect(tokenService.getToken()).toBe('existing-access-token');

      expect(dispatch).toHaveBeenCalledTimes(2);

      expect(dispatch).toHaveBeenNthCalledWith(
        2,
        changePasswordFailed({
          message: serverErrorMessage,
        }),
      );
    });
  });
});
