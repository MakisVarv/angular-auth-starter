import { RouterLink } from '@angular/router';
import { selectCurrentUser, selectIsUpdatingProfile } from './../../store/auth.selectors';
import { Component, inject, signal } from '@angular/core';
import { Auth } from '../../services/auth';
import { Store } from '@ngrx/store';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { updateProfileRequested, updateProfileSucceeded } from '../../store/auth.actions';
import { Actions, ofType } from '@ngrx/effects';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormField } from '../../../../shared/components/form/form-field/form-field';
import { whitespaceValidator } from '../../../../shared/validators/whitespace.validator';
@Component({
  imports: [RouterLink, ReactiveFormsModule, FormField],
  selector: 'app-profile',
  styleUrl: './profile.css',
  templateUrl: './profile.html',
  host: { class: 'flex-1 bg-slate-50 px-4 py-10' },
})
export class Profile {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);
  readonly edit = signal(false);
  user = this.store.selectSignal(selectCurrentUser);
  isUpdatingProfile = this.store.selectSignal(selectIsUpdatingProfile);
  title = 'Account Details';
  secTitle = 'Security';
  secSubTitle = 'Manage your account credentials and active sessions.';
  authService = inject(Auth);
  profileForm = new FormGroup({
    first_name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, whitespaceValidator],
    }),
    last_name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, whitespaceValidator],
    }),
    phone: new FormControl('', { nonNullable: true }),
  });
  constructor() {
    this.populateForm();
    this.actions$.pipe(ofType(updateProfileSucceeded), takeUntilDestroyed()).subscribe(() => {
      this.populateForm();
      this.edit.set(false);
    });
  }
  onSubmit(): void {
    if (!this.edit() || this.isUpdatingProfile()) {
      return;
    }

    this.profileForm.markAllAsTouched();

    if (this.profileForm.invalid) {
      return;
    }
    const formData = this.profileForm.getRawValue();
    const data = { ...formData, phone: formData.phone.trim() || null };
    this.store.dispatch(updateProfileRequested({ data }));
  }
  onCancel(): void {
    this.populateForm();
    this.edit.set(false);
  }
  populateForm(): void {
    const user = this.user();
    if (!user) return;
    this.profileForm.reset({
      first_name: user.first_name,
      last_name: user.last_name,
      phone: user.phone ?? '',
    });
  }
}
