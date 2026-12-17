import { inject, Service } from '@angular/core';
import { Auth } from './auth';
import { Store } from '@ngrx/store';
import {
  ChangeEmailData,
  ChangePasswordData,
  LoginCredentials,
  RegisterCredentials,
  ResetPasswordData,
} from '../types';
import { Token } from './token';
import {
  selectIsChangingEmail,
  selectIsChangingPassword,
  selectIsLoggingIn,
  selectIsLoggingOutAll,
  selectIsRegistering,
  selectIsResettingPassword,
} from '../store/auth.selectors';
import { getApiErrorMessage } from '../../../shared/api/api-error.utils';
import {
  loginSucceeded,
  loginFailed,
  loginRequested,
  registerSucceeded,
  registerFailed,
  registerRequested,
  changePasswordRequested,
  changePasswordFailed,
  changePasswordSucceeded,
  changeEmailRequested,
  changeEmailFailed,
  changeEmailSucceeded,
  resetPasswordRequested,
  resetPasswordFailed,
  resetPasswordSucceeded,
  logoutAllRequested,
  logoutAllSucceeded,
  logoutAllFailed,
} from '../store/auth.actions';
import { switchMap } from 'rxjs';

/**
 * Coordinates authentication operations that involve sensitive credentials.
 *
 * Credentials are passed directly to the Auth service instead of through
 * NgRx actions, reducing their exposure to logging and debugging tools.
 *
 * NgRx remains responsible for application state. The facade dispatches
 * credential-free lifecycle actions (requested, succeeded, failed) to
 * keep the state and UI synchronized with the operation.
 */
@Service()
export class AuthFacade {
  private readonly authService = inject(Auth);
  private readonly tokenService = inject(Token);
  private readonly store = inject(Store);
  private readonly isLoggingIn = this.store.selectSignal(selectIsLoggingIn);
  private readonly isRegistering = this.store.selectSignal(selectIsRegistering);
  private readonly isChangingPassword = this.store.selectSignal(selectIsChangingPassword);
  private readonly isChangingEmail = this.store.selectSignal(selectIsChangingEmail);
  private readonly isLoggingOutAll = this.store.selectSignal(selectIsLoggingOutAll);
  private readonly isResettingPassword = this.store.selectSignal(selectIsResettingPassword);
  login(credentials: LoginCredentials): void {
    if (this.isLoggingIn()) {
      return;
    }
    this.store.dispatch(loginRequested());
    this.authService.login(credentials).subscribe({
      next: (response) => {
        // Initialize the local session before announcing successful authentication,
        // so navigation and subsequent API requests have the correct access token.
        this.tokenService.startSession(response.access_token);
        this.store.dispatch(loginSucceeded({ user: response.user }));
      },
      error: (error: unknown) => {
        const message = getApiErrorMessage(error);
        this.store.dispatch(loginFailed({ message }));
      },
    });
  }
  register(credentials: RegisterCredentials): void {
    if (this.isRegistering()) {
      return;
    }
    this.store.dispatch(registerRequested());
    this.authService.register(credentials).subscribe({
      next: (response) => this.store.dispatch(registerSucceeded({ user: response })),
      error: (error: unknown) => {
        const message = getApiErrorMessage(error);
        this.store.dispatch(registerFailed({ message }));
      },
    });
  }
  changePassword(data: ChangePasswordData): void {
    if (this.isChangingPassword()) {
      return;
    }
    this.store.dispatch(changePasswordRequested());
    this.authService
      .reauthenticate(data.current_password)
      .pipe(
        switchMap((response) => {
          return this.authService.changePassword(response.access_token, data.new_password);
        }),
      )
      .subscribe({
        next: (response) =>
          this.store.dispatch(changePasswordSucceeded({ message: response.message })),
        error: (error: unknown) => {
          const message = getApiErrorMessage(error);
          this.store.dispatch(changePasswordFailed({ message }));
        },
      });
  }
  changeEmail(data: ChangeEmailData): void {
    if (this.isChangingEmail()) {
      return;
    }
    this.store.dispatch(changeEmailRequested());
    this.authService
      .reauthenticate(data.current_password)
      .pipe(
        switchMap((response) => {
          return this.authService.changeEmail(response.access_token, data.email);
        }),
      )
      .subscribe({
        next: (response) =>
          this.store.dispatch(changeEmailSucceeded({ message: response.message })),
        error: (error: unknown) => {
          const message = getApiErrorMessage(error);
          this.store.dispatch(changeEmailFailed({ message }));
        },
      });
  }
  logoutAll(current_password: string): void {
    if (this.isLoggingOutAll()) {
      return;
    }
    this.store.dispatch(logoutAllRequested());
    this.authService
      .reauthenticate(current_password)
      .pipe(
        switchMap((response) => {
          return this.authService.logoutAll(response.access_token);
        }),
      )
      .subscribe({
        next: () => this.store.dispatch(logoutAllSucceeded()),
        error: (error: unknown) => {
          const message = getApiErrorMessage(error);
          this.store.dispatch(logoutAllFailed({ message }));
        },
      });
  }
  resetPassword(data: ResetPasswordData): void {
    if (this.isResettingPassword()) {
      return;
    }
    this.store.dispatch(resetPasswordRequested());
    this.authService.resetPassword(data.token, data.new_password).subscribe({
      next: (response) => this.store.dispatch(resetPasswordSucceeded(response)),
      error: (error) => {
        const message = getApiErrorMessage(error);
        this.store.dispatch(resetPasswordFailed({ message }));
      },
    });
  }
}
