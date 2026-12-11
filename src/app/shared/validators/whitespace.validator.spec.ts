import { FormControl } from '@angular/forms';
import { whitespaceValidator } from './whitespace.validator';

describe('whitespaceValidator', () => {
  it('should accept a non-empty name', () => {
    const control = new FormControl('John');

    expect(whitespaceValidator(control)).toBeNull();
  });
  it('should reject whitespace-only strings', () => {
    const control = new FormControl('   ');

    expect(whitespaceValidator(control)).toEqual({ whitespace: true });
  });
});
