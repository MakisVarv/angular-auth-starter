import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { selectIsChangingEmail } from '../../store/auth.selectors';
import { Store } from '@ngrx/store';

@Component({
  imports: [RouterLink, ReactiveFormsModule],
  selector: 'app-change-email',
  styleUrl: './change-email.css',
  templateUrl: './change-email.html',
  host: { class: 'w-full max-w-md' },
})
export class ChangeEmail {
  private readonly store = inject(Store);
  readonly isChangingEmail = this.store.selectSignal(selectIsChangingEmail);
  back = '← Back to Profile';
  title = 'Change Email';
  changeEmailForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
}
