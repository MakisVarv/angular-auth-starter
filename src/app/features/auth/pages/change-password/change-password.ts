import { Component, inject } from '@angular/core';
import { selectCurrentUser, selectIsChangingPassword } from '../../store/auth.selectors';
import { Store } from '@ngrx/store';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-change-password',
  styleUrl: './change-password.css',
  templateUrl: './change-password.html',
})
export class ChangePassword {
  private readonly store = inject(Store);
  readonly currentUser = this.store.selectSignal(selectCurrentUser);
  readonly isChangingPassword = this.store.selectSignal(selectIsChangingPassword);
  back = '← Back to Profile';
  title = 'Change Password';
  changePasswordForm = new FormGroup({
    current_password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    new_password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    confirm_password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  onSubmit() {}
}
