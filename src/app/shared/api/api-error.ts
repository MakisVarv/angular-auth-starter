export interface ApiErrorResponse {
  message: string;
  code?: string;
}

export interface ApiValidationErrorResponse {
  errors: Record<string, string[]>;
}

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string' &&
    (!('code' in value) || value.code === undefined || typeof value.code === 'string')
  );
}
export function isApiValidationErrorResponse(value: unknown): value is ApiValidationErrorResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'errors' in value &&
    typeof value.errors === 'object' &&
    value.errors !== null &&
    !Array.isArray(value.errors) &&
    Object.values(value.errors).every(
      (messages) =>
        Array.isArray(messages) && messages.every((message) => typeof message === 'string'),
    )
  );
}
