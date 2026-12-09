import { Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { getValidationMessage } from '../../../utils/validation-messages';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-form-field',
  templateUrl: './form-field.html',
})
export class FormField {
  readonly label = input.required<string>();
  readonly inputId = input.required<string>();
  readonly type = input<string>('text');
  readonly placeholder = input<string>();
  readonly autocomplete = input<string>();
  readonly readOnly = input<boolean>(false);
  readonly control = input.required<FormControl<string>>();
  get errorMessage(): string | null {
    return getValidationMessage(this.control().errors, this.label(), this.errorMessages());
  }
  readonly errorMessages = input<Record<string, string>>({});
}
