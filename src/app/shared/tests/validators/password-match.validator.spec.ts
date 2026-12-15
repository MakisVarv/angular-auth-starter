import { FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { passwordMatchValidator } from '../../validators/password-match.validator';

describe('passwordMatchValidator', () => {
  const validator = passwordMatchValidator('password', 'confirmPassword');

  const createForm = (password: string, confirmPassword: string) =>
    new FormGroup({
      password: new FormControl(password),
      confirmPassword: new FormControl(confirmPassword),
    });

  it('should return null when passwords match', () => {
    const form = createForm('Password123', 'Password123');

    expect(validator(form)).toBeNull();
  });

  it('should return an error when passwords do not match', () => {
    const form = createForm('Password123', 'Different123');

    expect(validator(form)).toEqual({ password_mismatch: true });
  });

  it('should return null when both passwords are empty', () => {
    const form = createForm('', '');

    expect(validator(form)).toBeNull();
  });

  it('should return null when confirmation is empty', () => {
    const form = createForm('Password123', '');

    expect(validator(form)).toBeNull();
  });

  it('should return null when password is empty', () => {
    const form = createForm('', 'Password123');

    expect(validator(form)).toBeNull();
  });

  it('should return null when password control is missing', () => {
    const form = new FormGroup({
      confirmPassword: new FormControl('Password123'),
    });

    expect(validator(form)).toBeNull();
  });

  it('should return null when confirmation control is missing', () => {
    const form = new FormGroup({
      password: new FormControl('Password123'),
    });

    expect(validator(form)).toBeNull();
  });
});
