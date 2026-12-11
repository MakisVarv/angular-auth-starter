import { ValidationErrors } from '@angular/forms';

export function getValidationMessage(
  errors: ValidationErrors | null,
  label: string,
  customMessages: Record<string, string> = {},
): string | null {
  if (!errors) {
    return null;
  }
  if (errors['whitespace']) {
    return customMessages['whitespace'] ?? `${label} cannot contain only whitespace.`;
  }
  if (errors['required']) {
    return customMessages['required'] ?? `${label} is required.`;
  }

  if (errors['email']) {
    return customMessages['email'] ?? 'Please enter a valid email address.';
  }

  if (errors['minlength']) {
    return (
      customMessages['minlength'] ??
      `${label} must contain at least ${errors['minlength'].requiredLength} characters.`
    );
  }

  if (errors['maxlength']) {
    return (
      customMessages['maxlength'] ??
      `${label} must contain no more than ${errors['maxlength'].requiredLength} characters.`
    );
  }

  if (errors['min']) {
    return customMessages['min'] ?? `${label} must be at least ${errors['min'].min}.`;
  }

  if (errors['max']) {
    return customMessages['max'] ?? `${label} must not exceed ${errors['max'].max}.`;
  }

  if (errors['pattern']) {
    return customMessages['pattern'] ?? `${label} has an invalid format.`;
  }
  for (const errorKey of Object.keys(errors)) {
    const customMessage = customMessages[errorKey];

    if (customMessage !== undefined) {
      return customMessage;
    }
  }

  return `${label} is invalid.`;
}
