import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { selectIsLoggingIn } from '../../store/auth.selectors';
import { RouterLink } from '@angular/router';
import { FormField } from '../../../../shared/components/form/form-field/form-field';
import { PasswordField } from '../../../../shared/components/form/password-field/password-field';
import { AuthFacade } from '../../services/auth-facade';
@Component({
  imports: [ReactiveFormsModule, RouterLink, FormField, PasswordField],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private readonly store = inject(Store);
  private readonly authFacade = inject(AuthFacade);
  readonly isLoggingIn = this.store.selectSignal(selectIsLoggingIn);
  title = 'Login';

  loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  onSubmit(): void {
    this.loginForm.markAllAsTouched();

    if (this.loginForm.invalid) {
      return;
    }

    const credentials = this.loginForm.getRawValue();

    this.authFacade.login(credentials);
  }
}
