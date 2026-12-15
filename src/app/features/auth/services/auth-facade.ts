import { inject, Service } from '@angular/core';
import { Auth } from './auth';
import { Store } from '@ngrx/store';
import { LoginCredentials } from '../types';
import { Token } from './token';
import { selectIsLoggingIn } from '../store/auth.selectors';
import { getApiErrorMessage } from '../../../shared/api/api-error.utils';
import { loginSucceeded, loginFailed, loginRequested } from '../store/auth.actions';

@Service()
export class AuthFacade {
  private readonly authService = inject(Auth);
  private readonly tokenService = inject(Token);
  private readonly store = inject(Store);
  private readonly isLoggingIn = this.store.selectSignal(selectIsLoggingIn);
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
}
