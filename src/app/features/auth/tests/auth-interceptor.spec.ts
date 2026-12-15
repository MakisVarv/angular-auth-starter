import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Store } from '@ngrx/store';
import { firstValueFrom, Observable, of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { authInterceptor } from '../interceptors/auth-interceptor';
import { Token } from '../services/token';
import { TokenRefresh } from '../services/token-refresh';
import { RefreshTokenResponse } from '../types';
import { sessionExpired } from '../store/auth.actions';
import { environment } from '../../../../environments/environment';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let tokenService: Token;

  const apiUrl = `${environment.apiUrl}/users`;
  const externalUrl = 'https://example.com/resource';

  const isLoggingOut = signal(false);

  const refreshAccessToken = vi.fn<() => Observable<RefreshTokenResponse | null>>();

  const dispatch = vi.fn();

  const expireRequest = (request: TestRequest) => {
    request.flush(
      {
        message: 'Access token has expired.',
        code: 'access_token_expired',
      },
      {
        status: 401,
        statusText: 'Unauthorized',
      },
    );
  };

  beforeEach(() => {
    isLoggingOut.set(false);

    refreshAccessToken.mockReset();
    dispatch.mockReset();

    refreshAccessToken.mockReturnValue(of({ access_token: 'new-access-token' }));

    TestBed.configureTestingModule({
      providers: [
        Token,
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        {
          provide: TokenRefresh,
          useValue: {
            refreshAccessToken,
          },
        },
        {
          provide: Store,
          useValue: {
            dispatch,
            selectSignal: () => isLoggingOut,
          },
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    tokenService = TestBed.inject(Token);

    tokenService.startSession('old-access-token');
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should attach the access token to API requests', async () => {
    const result = firstValueFrom(http.get(apiUrl));

    const request = httpTesting.expectOne(apiUrl);

    expect(request.request.headers.get('Authorization')).toBe('Bearer old-access-token');

    request.flush({ success: true });

    expect(await result).toEqual({ success: true });
    expect(refreshAccessToken).not.toHaveBeenCalled();
  });

  it('should not attach the access token to external requests', async () => {
    const result = firstValueFrom(http.get(externalUrl));

    const request = httpTesting.expectOne(externalUrl);

    expect(request.request.headers.has('Authorization')).toBe(false);

    request.flush({ success: true });

    await result;
  });

  it('should preserve an existing authorization header', async () => {
    const result = firstValueFrom(
      http.get(apiUrl, {
        headers: {
          Authorization: 'Bearer explicit-token',
        },
      }),
    );

    const request = httpTesting.expectOne(apiUrl);

    expect(request.request.headers.get('Authorization')).toBe('Bearer explicit-token');

    request.flush({ success: true });

    await result;
  });

  it.each(['refresh', 'logout'])(
    'should exclude the %s endpoint from automatic token injection',
    async (endpoint) => {
      const url = `${environment.apiUrl}/auth/${endpoint}`;

      const result = firstValueFrom(http.post(url, {}));

      const request = httpTesting.expectOne(url);

      expect(request.request.headers.has('Authorization')).toBe(false);

      request.flush({ success: true });

      await result;

      expect(refreshAccessToken).not.toHaveBeenCalled();
    },
  );

  it('should forward requests without authorization when no token exists', async () => {
    tokenService.clearToken();

    const result = firstValueFrom(http.get(apiUrl));

    const request = httpTesting.expectOne(apiUrl);

    expect(request.request.headers.has('Authorization')).toBe(false);

    request.flush({ success: true });

    await result;
  });

  it('should refresh an expired access token and retry the request', async () => {
    const result = firstValueFrom(http.get(apiUrl));

    const originalRequest = httpTesting.expectOne(apiUrl);

    expect(originalRequest.request.headers.get('Authorization')).toBe('Bearer old-access-token');

    expireRequest(originalRequest);

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);

    const retryRequest = httpTesting.expectOne(apiUrl);

    expect(retryRequest.request.headers.get('Authorization')).toBe('Bearer new-access-token');

    expect(tokenService.getToken()).toBe('new-access-token');

    retryRequest.flush({ success: true });

    expect(await result).toEqual({ success: true });
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('should reuse an access token that has already been refreshed', async () => {
    const result = firstValueFrom(http.get(apiUrl));

    const originalRequest = httpTesting.expectOne(apiUrl);

    tokenService.setToken('already-refreshed-token');

    expireRequest(originalRequest);

    expect(refreshAccessToken).not.toHaveBeenCalled();

    const retryRequest = httpTesting.expectOne(apiUrl);

    expect(retryRequest.request.headers.get('Authorization')).toBe(
      'Bearer already-refreshed-token',
    );

    retryRequest.flush({ success: true });

    expect(await result).toEqual({ success: true });
  });

  it('should not initiate a token refresh during logout', async () => {
    const result = firstValueFrom(http.get(apiUrl));

    const rejection = expect(result).rejects.toMatchObject({
      status: 401,
    });

    const request = httpTesting.expectOne(apiUrl);

    isLoggingOut.set(true);

    expireRequest(request);

    await rejection;

    expect(refreshAccessToken).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();

    httpTesting.expectNone(apiUrl);
  });

  it('should invalidate the session when token refresh returns 401', async () => {
    refreshAccessToken.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            statusText: 'Unauthorized',
            error: {
              message: 'Invalid refresh token.',
            },
          }),
      ),
    );

    const result = firstValueFrom(http.get(apiUrl));

    const rejection = expect(result).rejects.toMatchObject({
      status: 401,
    });

    const request = httpTesting.expectOne(apiUrl);

    expireRequest(request);

    await rejection;

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(tokenService.getToken()).toBeNull();

    expect(dispatch).toHaveBeenCalledExactlyOnceWith(sessionExpired());

    httpTesting.expectNone(apiUrl);
  });

  it('should invalidate the session when refresh returns null', async () => {
    refreshAccessToken.mockReturnValue(of(null));

    const result = firstValueFrom(http.get(apiUrl));

    const rejection = expect(result).rejects.toMatchObject({
      status: 401,
    });

    const request = httpTesting.expectOne(apiUrl);

    expireRequest(request);

    await rejection;

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(tokenService.getToken()).toBeNull();

    expect(dispatch).toHaveBeenCalledExactlyOnceWith(sessionExpired());

    httpTesting.expectNone(apiUrl);
  });

  it('should not invalidate the session when refresh fails with a server error', async () => {
    refreshAccessToken.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 500,
            statusText: 'Internal Server Error',
          }),
      ),
    );

    const result = firstValueFrom(http.get(apiUrl));

    const rejection = expect(result).rejects.toMatchObject({
      status: 500,
    });

    const request = httpTesting.expectOne(apiUrl);

    expireRequest(request);

    await rejection;

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(tokenService.getToken()).toBe('old-access-token');
    expect(dispatch).not.toHaveBeenCalled();

    httpTesting.expectNone(apiUrl);
  });

  it('should not refresh the token for unrelated 401 errors', async () => {
    const result = firstValueFrom(http.get(apiUrl));

    const rejection = expect(result).rejects.toMatchObject({
      status: 401,
    });

    const request = httpTesting.expectOne(apiUrl);

    request.flush(
      {
        message: 'Invalid credentials.',
      },
      {
        status: 401,
        statusText: 'Unauthorized',
      },
    );

    await rejection;

    expect(refreshAccessToken).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();

    httpTesting.expectNone(apiUrl);
  });

  it('should not enter a retry loop when the retried request fails', async () => {
    const result = firstValueFrom(http.get(apiUrl));

    const rejection = expect(result).rejects.toMatchObject({
      status: 401,
    });

    const originalRequest = httpTesting.expectOne(apiUrl);

    expireRequest(originalRequest);

    const retryRequest = httpTesting.expectOne(apiUrl);

    expect(retryRequest.request.headers.get('Authorization')).toBe('Bearer new-access-token');

    expireRequest(retryRequest);

    await rejection;

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);

    httpTesting.expectNone(apiUrl);
  });
  it('should not restore an access token after session invalidation', () => {
    const refreshSubject = new Subject<RefreshTokenResponse>();

    refreshAccessToken.mockReturnValue(refreshSubject);

    const next = vi.fn();
    const error = vi.fn();

    http.get(apiUrl).subscribe({ next, error });

    const request = httpTesting.expectOne(apiUrl);

    expireRequest(request);

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);

    // Simulate session invalidation while refresh is pending.
    tokenService.clearToken();

    expect(tokenService.getToken()).toBeNull();

    // Simulate a delayed refresh response.
    refreshSubject.next({
      access_token: 'delayed-access-token',
    });

    refreshSubject.complete();

    expect(tokenService.getToken()).toBeNull();

    httpTesting.expectNone(apiUrl);

    expect(next).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(1);
  });
  it('should not overwrite the access token of a newer session', () => {
    const refreshSubject = new Subject<RefreshTokenResponse>();

    refreshAccessToken.mockReturnValue(refreshSubject);

    const next = vi.fn();
    const error = vi.fn();

    http.get(apiUrl).subscribe({ next, error });

    const request = httpTesting.expectOne(apiUrl);

    expireRequest(request);

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);

    tokenService.clearToken();
    tokenService.startSession('new-login-token');

    refreshSubject.next({
      access_token: 'delayed-access-token',
    });

    refreshSubject.complete();

    expect(tokenService.getToken()).toBe('new-login-token');

    httpTesting.expectNone(apiUrl);

    expect(next).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(1);
    expect(dispatch).not.toHaveBeenCalled();
  });
  it('should not invalidate a newer session when an old refresh fails', () => {
    const refreshSubject = new Subject<RefreshTokenResponse>();

    refreshAccessToken.mockReturnValue(refreshSubject);

    const next = vi.fn();
    const error = vi.fn();

    http.get(apiUrl).subscribe({ next, error });

    const request = httpTesting.expectOne(apiUrl);

    expireRequest(request);

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);

    tokenService.clearToken();
    tokenService.startSession('new-login-token');

    refreshSubject.error(
      new HttpErrorResponse({
        status: 401,
        statusText: 'Unauthorized',
        error: {
          message: 'Invalid refresh token.',
        },
      }),
    );

    expect(tokenService.getToken()).toBe('new-login-token');
    expect(dispatch).not.toHaveBeenCalled();

    expect(next).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(1);

    httpTesting.expectNone(apiUrl);
  });
  it('should not retry an old session request using a newer session token', () => {
    const next = vi.fn();
    const error = vi.fn();

    http.get(apiUrl).subscribe({ next, error });

    const request = httpTesting.expectOne(apiUrl);

    expect(request.request.headers.get('Authorization')).toBe('Bearer old-access-token');

    tokenService.clearToken();
    tokenService.startSession('new-login-token');

    expireRequest(request);

    expect(tokenService.getToken()).toBe('new-login-token');

    expect(refreshAccessToken).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();

    httpTesting.expectNone(apiUrl);

    expect(next).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(1);
  });
  it('should not dispatch sessionExpired after the session is already invalidated', () => {
    const refreshSubject = new Subject<RefreshTokenResponse>();

    refreshAccessToken.mockReturnValue(refreshSubject);

    const next = vi.fn();
    const error = vi.fn();

    http.get(apiUrl).subscribe({ next, error });

    const request = httpTesting.expectOne(apiUrl);

    expireRequest(request);

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);

    tokenService.clearToken();

    refreshSubject.error(
      new HttpErrorResponse({
        status: 401,
        statusText: 'Unauthorized',
      }),
    );

    expect(tokenService.getToken()).toBeNull();
    expect(dispatch).not.toHaveBeenCalled();

    expect(next).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(1);

    httpTesting.expectNone(apiUrl);
  });
  it('should retry concurrent requests after a shared refresh in the same session', () => {
    const refreshSubject = new Subject<RefreshTokenResponse>();

    refreshAccessToken.mockReturnValue(refreshSubject);

    const firstUrl = `${apiUrl}/1`;
    const secondUrl = `${apiUrl}/2`;

    const firstNext = vi.fn();
    const secondNext = vi.fn();
    const firstError = vi.fn();
    const secondError = vi.fn();

    http.get(firstUrl).subscribe({
      next: firstNext,
      error: firstError,
    });

    http.get(secondUrl).subscribe({
      next: secondNext,
      error: secondError,
    });

    const firstRequest = httpTesting.expectOne(firstUrl);
    const secondRequest = httpTesting.expectOne(secondUrl);

    expireRequest(firstRequest);
    expireRequest(secondRequest);

    expect(refreshAccessToken).toHaveBeenCalledTimes(2);

    refreshSubject.next({
      access_token: 'refreshed-access-token',
    });

    refreshSubject.complete();

    const firstRetry = httpTesting.expectOne(firstUrl);
    const secondRetry = httpTesting.expectOne(secondUrl);

    expect(firstRetry.request.headers.get('Authorization')).toBe('Bearer refreshed-access-token');

    expect(secondRetry.request.headers.get('Authorization')).toBe('Bearer refreshed-access-token');

    firstRetry.flush({ id: 1 });
    secondRetry.flush({ id: 2 });

    expect(firstNext).toHaveBeenCalledExactlyOnceWith({ id: 1 });
    expect(secondNext).toHaveBeenCalledExactlyOnceWith({ id: 2 });

    expect(firstError).not.toHaveBeenCalled();
    expect(secondError).not.toHaveBeenCalled();

    expect(tokenService.getToken()).toBe('refreshed-access-token');
    expect(dispatch).not.toHaveBeenCalled();
  });
});
