import { passwordMatchValidator } from './../../../../shared/validators/password-match.validator';
import { Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { registerRequested } from '../../store/auth.actions';
import { selectIsRegistering } from '../../store/auth.selectors';
import { PasswordField } from '../../../../shared/components/form/password-field/password-field';
import { FormField } from '../../../../shared/components/form/form-field/form-field';
import { whitespaceValidator } from '../../../../shared/validators/whitespace.validator';

@Component({
  imports: [ReactiveFormsModule, PasswordField, FormField],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  private readonly store = inject(Store);
  readonly isRegistering = this.store.selectSignal(selectIsRegistering);
  title = 'Register';
  error = '';

  registerForm = new FormGroup(
    {
      first_name: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, whitespaceValidator],
      }),
      last_name: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, whitespaceValidator],
      }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      phone: new FormControl(''),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      confirm_password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: [passwordMatchValidator('password', 'confirm_password')] },
  );
  onSubmit(): void {
    this.registerForm.markAllAsTouched();

    if (this.registerForm.invalid) {
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { confirm_password, ...credentials } = this.registerForm.getRawValue();

    this.store.dispatch(registerRequested({ credentials }));
    this.error = '';
  }
}
