import { Component, signal } from '@angular/core';
import { FormField } from '../form-field/form-field';
import { ReactiveFormsModule } from '@angular/forms';
import { LucideEye, LucideEyeOff } from '@lucide/angular';

@Component({
  imports: [ReactiveFormsModule, LucideEye, LucideEyeOff],
  selector: 'app-password-field',
  templateUrl: './password-field.html',
})
export class PasswordField extends FormField {
  readonly isPasswordVisible = signal(false);

  toggleVisibility() {
    this.isPasswordVisible.update((value) => !value);
  }
}
