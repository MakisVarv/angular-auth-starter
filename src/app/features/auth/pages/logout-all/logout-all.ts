import { AuthFacade } from './../../services/auth-facade';
import { selectIsLoggingOutAll } from './../../store/auth.selectors';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { selectCurrentUser } from '../../store/auth.selectors';
import { PasswordField } from '../../../../shared/components/form/password-field/password-field';

@Component({
  imports: [ReactiveFormsModule, RouterLink, PasswordField],
  selector: 'app-logout-all',
  styleUrl: './logout-all.css',
  templateUrl: './logout-all.html',
  host: { class: 'w-full max-w-md' },
})
export class LogoutAll {
  private readonly store = inject(Store);
  readonly currentUser = this.store.selectSignal(selectCurrentUser);
  private readonly authFacade = inject(AuthFacade);
  readonly isLoggingOutAll = this.store.selectSignal(selectIsLoggingOutAll);
  back = '← Back to Profile';
  title = 'Log out from all sessions';
  warning = 'This will sign you out of all devices, including your current session.';
  logoutAllForm = new FormGroup({
    current_password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  onSubmit() {
    if (this.isLoggingOutAll()) {
      return;
    }
    const user = this.currentUser();
    if (user === null) return;
    this.logoutAllForm.markAllAsTouched();

    if (this.logoutAllForm.invalid) {
      return;
    }
    const formData = this.logoutAllForm.getRawValue();
    const { current_password } = formData;
    this.authFacade.logoutAll(current_password);
  }
}
