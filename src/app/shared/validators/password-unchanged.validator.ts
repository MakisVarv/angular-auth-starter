import { AbstractControl, ValidatorFn } from '@angular/forms';

export const passwordUnchangedValidator = (
  passwordControlName: string,
  newPasswordControlName: string,
): ValidatorFn => {
  return (control: AbstractControl) => {
    const password = control.get(passwordControlName);
    const newPassword = control.get(newPasswordControlName);
    if (!password || !newPassword) {
      return null;
    }

    if (!password.value || !newPassword.value) {
      return null;
    }

    if (password.value === newPassword.value) {
      return { password_unchanged: true };
    }
    return null;
  };
};
