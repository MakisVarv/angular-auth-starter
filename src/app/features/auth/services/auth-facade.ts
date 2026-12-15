import { inject, Service } from '@angular/core';
import { Auth } from './auth';
import { Store } from '@ngrx/store';
import { LoginCredentials, RegisterCredentials } from '../types';
import { Token } from './token';
import { selectIsLoggingIn, selectIsRegistering } from '../store/auth.selectors';
import { getApiErrorMessage } from '../../../shared/api/api-error.utils';
import {
  loginSucceeded,
  loginFailed,
  loginRequested,
  registerSucceeded,
  registerFailed,
  registerRequested,
} from '../store/auth.actions';

@Service()
export class AuthFacade {
  private readonly authService = inject(Auth);
  private readonly tokenService = inject(Token);
  private readonly store = inject(Store);
  private readonly isLoggingIn = this.store.selectSignal(selectIsLoggingIn);
  private readonly isRegistering = this.store.selectSignal(selectIsRegistering);
  login(credentials: LoginCredentials): void {
    if (this.isLoggingIn()) {
      return;
    }
    this.store.dispatch(loginRequested());
    this.authService.login(credentials).subscribe({
      next: (response) => {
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
        return this.store.dispatch(registerFailed({ message }));
      },
    });
  }
}
