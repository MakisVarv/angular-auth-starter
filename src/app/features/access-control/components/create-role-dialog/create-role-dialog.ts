import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RolesService } from '../../../../shared/services/roles';
import { DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { Role } from '../../../../shared/models/types';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { whitespaceValidator } from '../../../../shared/validators/whitespace.validator';
import { FormField } from '../../../../shared/components/form/form-field/form-field';
import { catchError, EMPTY, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { getApiErrorMessage } from '../../../../shared/api/api-error.utils';

export interface CreateRoleDialogData {
  maxLevel: number;
}
@Component({
  imports: [FormField, ReactiveFormsModule],
  selector: 'app-create-role-dialog',
  templateUrl: './create-role-dialog.html',
})
export class CreateRoleDialog {
  readonly title = 'Create Role';
  private readonly dialogRef = inject<DialogRef<Role>>(DialogRef);
  readonly roleService = inject(RolesService);
  readonly data = inject<CreateRoleDialogData>(DIALOG_DATA);
  private readonly destroyRef = inject(DestroyRef);
  error = signal('');
  isSubmitting = signal(false);
  readonly roleForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(50), whitespaceValidator],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [whitespaceValidator, Validators.maxLength(255)],
    }),
    level: new FormControl<number | null>(null, {
      validators: [
        Validators.required,
        Validators.min(1),
        Validators.max(this.data.maxLevel),
        Validators.pattern(/^\d+$/),
      ],
    }),
  });
  onSubmit() {
    this.error.set('');
    this.roleForm.markAllAsTouched();
    if (!this.roleForm.valid) {
      return;
    }
    if (this.isSubmitting()) {
      return;
    }
    const { name, description, level } = this.roleForm.getRawValue();
    if (level === null) {
      return;
    }
    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      level,
    };
    this.isSubmitting.set(true);
    this.roleService
      .createRole(payload)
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
