import { AbstractControl, ValidatorFn } from '@angular/forms';

export const passwordMatchValidator = (
  passwordControlName: string,
  confirmPasswordControlName: string,
): ValidatorFn => {
  return (control: AbstractControl) => {
    const password = control.get(passwordControlName);
    const confirmPassword = control.get(confirmPasswordControlName);
    if (!password || !confirmPassword) {
      return null;
    }

    if (!password.value || !confirmPassword.value) {
      return null;
    }

    if (password.value !== confirmPassword.value) {
      return { password_mismatch: true };
    }
    return null;
  };
};
