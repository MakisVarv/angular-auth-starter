import { Component, inject, OnInit } from '@angular/core';
import { Store } from '@ngrx/store';
import {
  selectForgotPasswordMessage,
  selectForgotPasswordStatus,
  selectIsForgettingPassword,
} from '../../store/auth.selectors';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forgotPasswordRequested, forgotPasswordStateReset } from '../../store/auth.actions';
import { FormField } from '../../../../shared/components/form/form-field/form-field';

@Component({
  imports: [ReactiveFormsModule, RouterLink, FormField],
  selector: 'app-forgot-password',
  styleUrl: './forgot-password.css',
  templateUrl: './forgot-password.html',
  host: { class: 'w-full max-w-md' },
})
export class ForgotPassword implements OnInit {
  ngOnInit() {
    const status = this.forgotPasswordStatus();
    if (status == 'error' || status === 'success') {
      this.store.dispatch(forgotPasswordStateReset());
    }
  }
  back = '← Back to login';
  title = 'Forgot password?';

  private readonly store = inject(Store);
  readonly forgotPasswordStatus = this.store.selectSignal(selectForgotPasswordStatus);
  readonly forgotPasswordMessage = this.store.selectSignal(selectForgotPasswordMessage);
  readonly isForgettingPassword = this.store.selectSignal(selectIsForgettingPassword);
  forgotPasswordForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });
  onSubmit() {
    if (this.isForgettingPassword()) {
      return;
    }
    this.forgotPasswordForm.markAllAsTouched();

    if (this.forgotPasswordForm.invalid) {
      return;
    }
    const { email } = this.forgotPasswordForm.getRawValue();
    this.store.dispatch(forgotPasswordRequested({ email: email.trim().toLowerCase() }));
  }
}
