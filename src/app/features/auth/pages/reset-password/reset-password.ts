import { Component, inject } from '@angular/core';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { selectIsResettingPassword } from '../../store/auth.selectors';
import { ActivatedRoute } from '@angular/router';
import { toast } from 'ngx-sonner';
import { resetPasswordRequested } from '../../store/auth.actions';
import { PasswordField } from '../../../../shared/components/form/password-field/password-field';
import { passwordMatchValidator } from '../../../../shared/validators/password-match.validator';

@Component({
  imports: [ReactiveFormsModule, PasswordField],
  selector: 'app-reset-password',
  templateUrl: './reset-password.html',
  host: { class: 'w-full max-w-md' },
})
export class ResetPassword {
  private readonly route = inject(ActivatedRoute);
  protected readonly token = this.route.snapshot.queryParamMap.get('token');
  private readonly store = inject(Store);
  title = 'Set a new password';
  readonly isResettingPassword = this.store.selectSignal(selectIsResettingPassword);
  resetPasswordForm = new FormGroup(
    {
      new_password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8)],
      }),
      confirm_password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: [passwordMatchValidator('new_password', 'confirm_password')] },
  );
  onSubmit() {
    if (this.isResettingPassword()) {
      return;
    }

    const token = this.token;

    if (!token?.trim()) {
      toast.error('This password reset link is invalid or incomplete.');
      return;
    }

    this.resetPasswordForm.markAllAsTouched();

    if (this.resetPasswordForm.invalid) {
      return;
    }

    const { new_password } = this.resetPasswordForm.getRawValue();

    this.store.dispatch(
      resetPasswordRequested({
        data: { token, new_password },
      }),
    );
  }
}
