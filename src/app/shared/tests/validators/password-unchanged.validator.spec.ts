import { FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { passwordUnchangedValidator } from '../../validators/password-unchanged.validator';

describe('passwordUnchangedValidator', () => {
  const validator = passwordUnchangedValidator('current_password', 'new_password');

  const createForm = (currentPassword: string, newPassword: string) =>
    new FormGroup({
      current_password: new FormControl(currentPassword),
      new_password: new FormControl(newPassword),
    });

  it('should return null when passwords are different', () => {
    const form = createForm('Password123', 'Password456');

    expect(validator(form)).toBeNull();
  });

  it('should return an error when passwords are identical', () => {
    const form = createForm('Password123', 'Password123');

    expect(validator(form)).toEqual({ password_unchanged: true });
  });

  it('should return null when both passwords are empty', () => {
    const form = createForm('', '');

    expect(validator(form)).toBeNull();
  });

  it('should return null when the current password is empty', () => {
    const form = createForm('', 'Password123');

    expect(validator(form)).toBeNull();
  });

  it('should return null when the new password is empty', () => {
    const form = createForm('Password123', '');

    expect(validator(form)).toBeNull();
  });

  it('should return null when the current password control is missing', () => {
    const form = new FormGroup({
      new_password: new FormControl('Password123'),
    });

    expect(validator(form)).toBeNull();
  });

  it('should return null when the new password control is missing', () => {
    const form = new FormGroup({
      current_password: new FormControl('Password123'),
    });

    expect(validator(form)).toBeNull();
  });
});
