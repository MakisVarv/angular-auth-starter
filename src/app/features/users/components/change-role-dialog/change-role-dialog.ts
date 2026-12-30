import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { User, Role } from '../../../../shared/models/types';
import { DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { UsersService } from '../../services/users';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

export interface ChangeRoleDialogData {
  user: User;
  assignableRoles: Role[];
}

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-change-role-dialog',
  templateUrl: './change-role-dialog.html',
})
export class ChangeRoleDialog {
  private readonly dialogRef = inject<DialogRef<User>>(DialogRef);
  readonly userService = inject(UsersService);
  private readonly destroyRef = inject(DestroyRef);
  readonly data = inject<ChangeRoleDialogData>(DIALOG_DATA);
  error = signal('');
  isSubmitting = signal(false);
  title = 'Change Role';

  subTitle = computed(() => {
    const user = this.data.user;
    return `Change the role assigned to ${user.first_name} ${user.last_name}.`;
  });
  readonly changeRoleForm = new FormGroup({
    role_id: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  onSubmit() {
    this.error.set('');
    this.changeRoleForm.markAllAsTouched();
    if (!this.changeRoleForm.valid) {
      return;
    }
    if (this.isSubmitting()) {
      return;
    }
    this.isSubmitting.set(true);
    const user = this.data.user;
    const { role_id } = this.changeRoleForm.getRawValue();
    this.userService
      .changeUserRole(user.id, role_id)
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((user) => this.dialogRef.close(user));
  }
  cancel() {
    this.dialogRef.close();
  }
}
