import { HttpErrorResponse } from '@angular/common/http';
import { isApiErrorResponse, isApiValidationErrorResponse } from './api-error';

export function getApiErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'An unexpected error occurred.';
  }
  const status = error.status;
  if (status === 0) {
    return 'Unable to connect to the server. Please try again.';
  }
  if (status >= 500 && status < 600) {
    return 'A server error occurred. Please try again later.';
  }
  if (status === 429) {
    return 'Too many requests. Please try again later.';
  }
  const body: unknown = error.error;
  if (isApiErrorResponse(body) && status >= 400 && status < 500) {
    return body.message.trim() || 'Something went wrong. Please try again.';
  }
  if (isApiValidationErrorResponse(body) && status === 422) {
    const message = Object.values(body.errors).flat().join(' ').trim();

    return message || 'Please check your input and try again.';
  }
  return 'Something went wrong. Please try again.';
}
