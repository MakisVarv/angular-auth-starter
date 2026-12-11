import { AbstractControl, ValidatorFn } from '@angular/forms';

export const whitespaceValidator: ValidatorFn = (control: AbstractControl) => {
  const value = control.value;
  if (typeof value !== 'string') {
    return null;
  }
  if (value.length > 0 && !value.trim()) {
    return { whitespace: true };
  }
  return null;
};
