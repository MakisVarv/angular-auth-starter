import { FormControl } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { whitespaceValidator } from '../../validators/whitespace.validator';

describe('whitespaceValidator', () => {
  it('should accept a non-empty name', () => {
    const control = new FormControl('John');

    expect(whitespaceValidator(control)).toBeNull();
  });

  it('should reject whitespace-only strings', () => {
    const control = new FormControl('   ');

    expect(whitespaceValidator(control)).toEqual({ whitespace: true });
  });

  it('should accept an empty string', () => {
    const control = new FormControl('');

    expect(whitespaceValidator(control)).toBeNull();
  });

  it('should accept strings with surrounding spaces', () => {
    const control = new FormControl(' John ');

    expect(whitespaceValidator(control)).toBeNull();
  });

  it('should reject strings containing only tabs and newlines', () => {
    const control = new FormControl('\t\n');

    expect(whitespaceValidator(control)).toEqual({ whitespace: true });
  });

  it('should ignore null values', () => {
    const control = new FormControl(null);

    expect(whitespaceValidator(control)).toBeNull();
  });

  it('should ignore numeric values', () => {
    const control = new FormControl(123);

    expect(whitespaceValidator(control)).toBeNull();
  });
});
