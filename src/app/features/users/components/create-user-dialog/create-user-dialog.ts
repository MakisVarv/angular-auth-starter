import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { whitespaceValidator } from '../../../../shared/validators/whitespace.validator';
import { FormField } from '../../../../shared/components/form/form-field/form-field';
import { PasswordField } from '../../../../shared/components/form/password-field/password-field';
import { passwordMatchValidator } from '../../../../shared/validators/password-match.validator';
import { Role, User } from '../../../../shared/models/types';
import { UsersService } from '../../services/users';
import { UserRequest } from '../../types';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { getApiErrorMessage } from '../../../../shared/api/api-error.utils';

export interface CreateUserDialogData {
  roles: Role[];
}
@Component({
  imports: [FormField, PasswordField, ReactiveFormsModule],
  selector: 'app-create-user-dialog',
  templateUrl: './create-user-dialog.html',
})
export class CreateUserDialog {
  readonly title = 'Create User';
  readonly subTitle = 'Create a new user account and assign a role.';
  private readonly dialogRef = inject<DialogRef<User>>(DialogRef);
  readonly userService = inject(UsersService);
  readonly data = inject<CreateUserDialogData>(DIALOG_DATA);
  private readonly destroyRef = inject(DestroyRef);
  error = signal('');
  isSubmitting = signal(false);
  readonly userForm = new FormGroup(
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
      phone: new FormControl('', {
        nonNullable: true,
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8)],
      }),
      confirm_password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      role_id: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: [passwordMatchValidator('password', 'confirm_password')] },
  );

  onSubmit() {
    this.error.set('');
    this.userForm.markAllAsTouched();
    if (!this.userForm.valid) {
      return;
    }
    if (this.isSubmitting()) {
      return;
    }
    this.isSubmitting.set(true);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { confirm_password, ...userDetails } = this.userForm.getRawValue();

    const payload: UserRequest = {
      ...userDetails,
      phone: userDetails.phone.trim() || null,
    };
    this.userService
      .createUser(payload)
      .pipe(
        finalize(() => {
          this.isSubmitting.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (user) => {
          this.dialogRef.close(user);
        },
        error: (error: unknown) => {
          this.error.set(getApiErrorMessage(error));
        },
      });
  }

  close() {
    this.dialogRef.close();
  }
}
