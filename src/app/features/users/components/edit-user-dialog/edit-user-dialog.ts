import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { User } from '../../../../shared/models/types';
import { UsersService } from '../../services/users';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { whitespaceValidator } from '../../../../shared/validators/whitespace.validator';
import { UserEditRequest } from '../../types';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { getApiErrorMessage } from '../../../../shared/api/api-error.utils';
import { FormField } from '../../../../shared/components/form/form-field/form-field';

@Component({
  imports: [FormField, ReactiveFormsModule],
  selector: 'app-edit-user-dialog',
  templateUrl: './edit-user-dialog.html',
})
export class EditUserDialog {
  readonly title = 'Edit User';
  private readonly dialogRef = inject<DialogRef<User>>(DialogRef);
  readonly userService = inject(UsersService);
  private readonly destroyRef = inject(DestroyRef);
  readonly data = inject<User>(DIALOG_DATA);
  error = signal('');
  isSubmitting = signal(false);
  readonly userForm = new FormGroup({
    first_name: new FormControl(this.data.first_name, {
      nonNullable: true,
      validators: [Validators.required, whitespaceValidator],
    }),
    last_name: new FormControl(this.data.last_name, {
      nonNullable: true,
      validators: [Validators.required, whitespaceValidator],
    }),
    email: new FormControl(this.data.email, {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    phone: new FormControl(this.data.phone ?? '', {
      nonNullable: true,
    }),
  });
  onSubmit() {
    this.error.set('');
    this.userForm.markAllAsTouched();
    if (!this.userForm.valid) {
      return;
    }
    if (this.isSubmitting()) {
      return;
    }
    const userDetails = this.userForm.getRawValue();
    const payload: UserEditRequest = {};
    const fields = ['first_name', 'last_name', 'email'] as const;
    for (const field of fields) {
      if (userDetails[field] !== this.data[field]) {
        payload[field] = userDetails[field];
      }
    }
    const phone = userDetails.phone.trim() || null;
    if (phone !== this.data.phone) {
      payload.phone = phone;
    }
    if (Object.keys(payload).length === 0) {
      return;
    }
    this.isSubmitting.set(true);
    this.userService
      .updateUser(this.data.id, payload)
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
