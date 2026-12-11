import { FormControl } from '@angular/forms';
import { whitespaceValidator } from './whitespace.validator';

describe('whitespaceValidator', () => {
  it('should accept a non-empty name', () => {
    const control = new FormControl('John');

    expect(whitespaceValidator(control)).toBeNull();
  });
});
