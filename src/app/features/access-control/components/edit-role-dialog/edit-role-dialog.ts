import { DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { Role } from '../../../../shared/models/types';
import { RolesService } from '../../../../shared/services/roles';
import { whitespaceValidator } from '../../../../shared/validators/whitespace.validator';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, finalize } from 'rxjs';
import { getApiErrorMessage } from '../../../../shared/api/api-error.utils';
import { isProtectedRole } from '../../authorization';
import { FormField } from '../../../../shared/components/form/form-field/form-field';

export interface EditRoleDialogData {
  role: Role;
  maxLevel: number;
}

@Component({
  imports: [ReactiveFormsModule, FormField],
  selector: 'app-edit-role-dialog',
  templateUrl: './edit-role-dialog.html',
})
export class EditRoleDialog {
  readonly title = 'Edit Role';
  private readonly dialogRef = inject<DialogRef<Role>>(DialogRef);
  readonly roleService = inject(RolesService);
  readonly data = inject<EditRoleDialogData>(DIALOG_DATA);
  private readonly destroyRef = inject(DestroyRef);
  readonly isProtected = isProtectedRole(this.data.role);
  error = signal('');
  isSubmitting = signal(false);
  readonly roleForm = new FormGroup({
    name: new FormControl(
      {
        value: this.data.role.name,
        disabled: this.isProtected,
      },
      {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(50), whitespaceValidator],
      },
    ),
    description: new FormControl(this.data.role.description ?? '', {
      nonNullable: true,
      validators: [whitespaceValidator, Validators.maxLength(255)],
    }),
    level: new FormControl<number | null>(
      {
        value: this.data.role.level,
        disabled: this.isProtected,
      },
      {
        validators: [
          Validators.required,
          Validators.min(1),
          Validators.max(this.data.maxLevel),
          Validators.pattern(/^\d+$/),
        ],
      },
    ),
  });
  onSubmit() {
    this.error.set('');
    const role = this.data.role;
    this.roleForm.markAllAsTouched();
    if (!this.roleForm.valid) {
      return;
    }
    if (this.isSubmitting()) {
      return;
    }
    const { name, description, level } = this.roleForm.getRawValue();
    if (level === null) return;

    const payload: {
      name?: string;
      description?: string | null;
      level?: number;
    } = {
      name: name.trim(),
      description: description.trim() || null,
      level,
    };

    const fields = ['name', 'description', 'level'] as const;

    for (const field of fields) {
      if (this.roleForm.controls[field].disabled || payload[field] === role[field]) {
        delete payload[field];
      }
    }
    if (Object.keys(payload).length === 0) {
      return;
    }
    this.isSubmitting.set(true);
    this.roleService
      .updateRole(role.id, payload)
      .pipe(
        catchError((error: unknown) => {
          this.error.set(getApiErrorMessage(error));
          return EMPTY;
        }),
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((role) => this.dialogRef.close(role));
  }
  close() {
    this.dialogRef.close();
  }
}
