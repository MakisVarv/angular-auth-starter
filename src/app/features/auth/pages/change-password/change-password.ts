import { Component, inject } from '@angular/core';
import { selectCurrentUser, selectIsChangingPassword } from '../../store/auth.selectors';
import { Store } from '@ngrx/store';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { toast } from 'ngx-sonner';
import { changePasswordRequested } from '../../store/auth.actions';
import { PasswordField } from '../../../../shared/components/form/password-field/password-field';
import { passwordMatchValidator } from '../../../../shared/validators/password-match.validator';

@Component({
  imports: [ReactiveFormsModule, RouterLink, PasswordField],
  selector: 'app-change-password',
  styleUrl: './change-password.css',
  templateUrl: './change-password.html',
  host: { class: 'w-full max-w-md' },
})
export class ChangePassword {
  private readonly store = inject(Store);
  readonly currentUser = this.store.selectSignal(selectCurrentUser);
  readonly isChangingPassword = this.store.selectSignal(selectIsChangingPassword);
  back = '← Back to Profile';
  title = 'Change Password';
  changePasswordForm = new FormGroup(
    {
      current_password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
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
    if (this.isChangingPassword()) {
      return;
    }
    const user = this.currentUser();
    if (user === null) return;
    this.changePasswordForm.markAllAsTouched();

    if (this.changePasswordForm.invalid) {
      return;
    }
    const formData = this.changePasswordForm.getRawValue();
    const { current_password, new_password } = formData;

    if (new_password === current_password) {
      toast.error('Your new password must be different from your current password.');
      return;
    }
    this.store.dispatch(changePasswordRequested({ data: { current_password, new_password } }));
  }
}
