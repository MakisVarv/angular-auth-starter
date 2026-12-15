import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { selectCurrentUser, selectIsChangingEmail } from '../../store/auth.selectors';
import { Store } from '@ngrx/store';
import { changeEmailRequested } from '../../store/auth.actions';
import { toast } from 'ngx-sonner';
import { FormField } from '../../../../shared/components/form/form-field/form-field';
import { PasswordField } from '../../../../shared/components/form/password-field/password-field';
import { AuthFacade } from '../../services/auth-facade';

@Component({
  imports: [RouterLink, ReactiveFormsModule, FormField, PasswordField],
  selector: 'app-change-email',
  styleUrl: './change-email.css',
  templateUrl: './change-email.html',
  host: { class: 'w-full max-w-md' },
})
export class ChangeEmail {
  private readonly store = inject(Store);
  readonly currentUser = this.store.selectSignal(selectCurrentUser);
  private readonly authFacade = inject(AuthFacade);
  readonly isChangingEmail = this.store.selectSignal(selectIsChangingEmail);
  back = '← Back to Profile';
  title = 'Change Email';
  changeEmailForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    current_password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  onSubmit() {
    if (this.isChangingEmail()) {
      return;
    }
    const user = this.currentUser();
    if (user === null) return;
    this.changeEmailForm.markAllAsTouched();

    if (this.changeEmailForm.invalid) {
      return;
    }
    const formData = this.changeEmailForm.getRawValue();
    const data = { ...formData, email: formData.email.trim().toLowerCase() };
    if (user.email.trim().toLowerCase() === data.email) {
      toast.error('Please enter a different email address.');
      return;
    }
    this.authFacade.changeEmail(data);
  }
}
