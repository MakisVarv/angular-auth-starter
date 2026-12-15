import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { getApiErrorMessage } from '../../api/api-error.utils';

describe('getApiErrorMessage', () => {
  const createError = (status: number, body: unknown) =>
    new HttpErrorResponse({
      status,
      error: body,
    });

  it('should handle unexpected non-HTTP errors', () => {
    const error = new Error('Unexpected error');

    expect(getApiErrorMessage(error)).toBe('An unexpected error occurred.');
  });

  it('should handle network errors', () => {
    const error = createError(0, new TypeError('Failed to fetch'));

    expect(getApiErrorMessage(error)).toBe('Unable to connect to the server. Please try again.');
  });

  it('should handle server errors without exposing internal messages', () => {
    const error = createError(500, {
      message: 'Default registration role is not configured.',
    });

    expect(getApiErrorMessage(error)).toBe('A server error occurred. Please try again later.');
  });

  it('should handle rate-limiting errors', () => {
    const error = createError(429, {
      message: 'Rate limit exceeded.',
    });

    expect(getApiErrorMessage(error)).toBe('Too many requests. Please try again later.');
  });

  it('should extract application error messages', () => {
    const error = createError(401, {
      message: 'Invalid credentials.',
    });

    expect(getApiErrorMessage(error)).toBe('Invalid credentials.');
  });

  it('should handle application errors containing a code', () => {
    const error = createError(401, {
      message: 'Access token has expired.',
      code: 'access_token_expired',
    });

    expect(getApiErrorMessage(error)).toBe('Access token has expired.');
  });

  it('should trim application error messages', () => {
    const error = createError(400, {
      message: '  Invalid request.  ',
    });

    expect(getApiErrorMessage(error)).toBe('Invalid request.');
  });

  it('should handle empty application error messages', () => {
    const error = createError(400, {
      message: '',
    });

    expect(getApiErrorMessage(error)).toBe('Something went wrong. Please try again.');
  });

  it('should handle whitespace-only application error messages', () => {
    const error = createError(400, {
      message: '   ',
    });

    expect(getApiErrorMessage(error)).toBe('Something went wrong. Please try again.');
  });

  it('should combine backend validation messages', () => {
    const error = createError(422, {
      errors: {
        email: ['Invalid email address.'],
        password: ['Password is too short.', 'Password is too weak.'],
      },
    });

    expect(getApiErrorMessage(error)).toBe(
      'Invalid email address. Password is too short. Password is too weak.',
    );
  });

  it('should handle an empty validation error dictionary', () => {
    const error = createError(422, {
      errors: {},
    });

    expect(getApiErrorMessage(error)).toBe('Please check your input and try again.');
  });

  it('should handle whitespace-only validation messages', () => {
    const error = createError(422, {
      errors: {
        email: ['   '],
      },
    });

    expect(getApiErrorMessage(error)).toBe('Please check your input and try again.');
  });

  it('should handle malformed validation responses', () => {
    const error = createError(422, {
      errors: {
        email: [123],
      },
    });

    expect(getApiErrorMessage(error)).toBe('Something went wrong. Please try again.');
  });

  it('should handle unrecognized response structures', () => {
    const error = createError(404, {
      detail: 'Not Found',
    });

    expect(getApiErrorMessage(error)).toBe('Something went wrong. Please try again.');
  });

  it('should handle null response bodies', () => {
    const error = createError(400, null);

    expect(getApiErrorMessage(error)).toBe('Something went wrong. Please try again.');
  });

  it('should handle plain-text response bodies', () => {
    const error = createError(400, 'Bad Request');

    expect(getApiErrorMessage(error)).toBe('Something went wrong. Please try again.');
  });
});
