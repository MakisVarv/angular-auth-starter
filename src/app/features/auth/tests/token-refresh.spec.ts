import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { TokenRefresh } from '../services/token-refresh';
import { environment } from '../../../../environments/environment';
import { Token } from '../services/token';

describe('TokenRefresh', () => {
  let service: TokenRefresh;
  let httpTesting: HttpTestingController;
  let tokenService: Token;
  const refreshUrl = `${environment.apiUrl}/auth/refresh`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [Token, TokenRefresh, provideHttpClient(), provideHttpClientTesting()],
    });

    tokenService = TestBed.inject(Token);
    service = TestBed.inject(TokenRefresh);
    httpTesting = TestBed.inject(HttpTestingController);

    document.cookie = 'csrf_refresh_token=test-csrf-token; path=/';
  });

  afterEach(() => {
    document.cookie = 'csrf_refresh_token=; Max-Age=0; path=/';
    httpTesting.verify();
  });

  it('should share a single HTTP request between concurrent refresh calls', async () => {
    const first = firstValueFrom(service.refreshAccessToken());
    const second = firstValueFrom(service.refreshAccessToken());
    const third = firstValueFrom(service.refreshAccessToken());

    const request = httpTesting.expectOne(refreshUrl);

    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('X-CSRF-TOKEN')).toBe('test-csrf-token');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual({});

    const response = {
      access_token: 'new-access-token',
    };

    request.flush(response);

    const results = await Promise.all([first, second, third]);

    expect(results).toEqual([response, response, response]);
  });

  it('should allow a new refresh after the previous refresh completes', async () => {
    const first = firstValueFrom(service.refreshAccessToken());

    const firstRequest = httpTesting.expectOne(refreshUrl);

    const firstResponse = {
      access_token: 'first-access-token',
    };

    firstRequest.flush(firstResponse);

    expect(await first).toEqual(firstResponse);

    const second = firstValueFrom(service.refreshAccessToken());

    const secondRequest = httpTesting.expectOne(refreshUrl);

    const secondResponse = {
      access_token: 'second-access-token',
    };

    secondRequest.flush(secondResponse);

    expect(await second).toEqual(secondResponse);
  });

  it('should allow a new refresh after a failed refresh', async () => {
    const first = firstValueFrom(service.refreshAccessToken());

    const firstRequest = httpTesting.expectOne(refreshUrl);

    const rejection = expect(first).rejects.toMatchObject({
      status: 500,
    });

    firstRequest.flush(null, {
      status: 500,
      statusText: 'Internal Server Error',
    });

    await rejection;

    const second = firstValueFrom(service.refreshAccessToken());

    const secondRequest = httpTesting.expectOne(refreshUrl);

    const response = {
      access_token: 'recovered-access-token',
    };

    secondRequest.flush(response);

    expect(await second).toEqual(response);
  });

  it('should return null without making a request when the CSRF cookie is missing', async () => {
    document.cookie = 'csrf_refresh_token=; Max-Age=0; path=/';

    const result = await firstValueFrom(service.refreshAccessToken());

    expect(result).toBeNull();

    httpTesting.expectNone(refreshUrl);
  });

  it('should complete immediately when no refresh is active', async () => {
    const result = await firstValueFrom(service.waitForActiveRefresh());

    expect(result).toBeUndefined();

    httpTesting.expectNone(refreshUrl);
  });

  it('should wait for an active refresh to complete successfully', async () => {
    const refresh = firstValueFrom(service.refreshAccessToken());

    const request = httpTesting.expectOne(refreshUrl);

    const next = vi.fn();
    const complete = vi.fn();
    const error = vi.fn();

    service.waitForActiveRefresh().subscribe({
      next,
      complete,
      error,
    });

    expect(next).not.toHaveBeenCalled();
    expect(complete).not.toHaveBeenCalled();

    const response = {
      access_token: 'new-access-token',
    };

    request.flush(response);

    expect(await refresh).toEqual(response);

    expect(next).toHaveBeenCalledExactlyOnceWith(undefined);
    expect(complete).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
  });

  it('should finish waiting even when the active refresh fails', async () => {
    const refresh = firstValueFrom(service.refreshAccessToken());

    const request = httpTesting.expectOne(refreshUrl);

    const rejection = expect(refresh).rejects.toMatchObject({
      status: 401,
    });

    const next = vi.fn();
    const complete = vi.fn();
    const error = vi.fn();

    service.waitForActiveRefresh().subscribe({
      next,
      complete,
      error,
    });

    expect(next).not.toHaveBeenCalled();
    expect(complete).not.toHaveBeenCalled();

    request.flush(
      { message: 'Invalid refresh token.' },
      {
        status: 401,
        statusText: 'Unauthorized',
      },
    );

    await rejection;

    expect(next).toHaveBeenCalledExactlyOnceWith(undefined);
    expect(complete).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
  });
  it('should not share an older session refresh response with a newer session', async () => {
    tokenService.startSession('session-a-token');

    service.refreshAccessToken().subscribe({
      error: vi.fn(),
    });

    const oldRequest = httpTesting.expectOne(refreshUrl);

    tokenService.clearToken();
    tokenService.startSession('session-b-token');

    document.cookie = 'csrf_refresh_token=session-b-csrf; path=/';

    const newSessionNext = vi.fn();
    const newSessionError = vi.fn();

    const subscription = service.refreshAccessToken().subscribe({
      next: newSessionNext,
      error: newSessionError,
    });

    // Do not start a parallel refresh while the old one is pending.
    httpTesting.expectNone(refreshUrl);

    oldRequest.flush({
      access_token: 'session-a-refreshed-token',
    });

    // Session B must not consume Session A's response.
    expect(newSessionNext).not.toHaveBeenCalled();

    expect(newSessionError).not.toHaveBeenCalledWith(expect.objectContaining({ status: 401 }));

    // Session B must now be able to refresh independently.
    const result = firstValueFrom(service.refreshAccessToken());

    const newRequest = httpTesting.expectOne(refreshUrl);

    expect(newRequest.request.headers.get('X-CSRF-TOKEN')).toBe('session-b-csrf');

    const response = {
      access_token: 'session-b-refreshed-token',
    };

    newRequest.flush(response);

    expect(await result).toEqual(response);

    expect(subscription.closed).toBe(true);
  });
  it('should not propagate an older session refresh failure to a newer session', async () => {
    tokenService.startSession('session-a-token');

    service.refreshAccessToken().subscribe({
      error: vi.fn(),
    });

    const oldRequest = httpTesting.expectOne(refreshUrl);

    tokenService.clearToken();
    tokenService.startSession('session-b-token');

    document.cookie = 'csrf_refresh_token=session-b-csrf; path=/';

    const newSessionNext = vi.fn();
    const newSessionError = vi.fn();

    const subscription = service.refreshAccessToken().subscribe({
      next: newSessionNext,
      error: newSessionError,
    });

    httpTesting.expectNone(refreshUrl);

    oldRequest.flush(
      { message: 'Invalid refresh token.' },
      {
        status: 401,
        statusText: 'Unauthorized',
      },
    );

    expect(newSessionNext).not.toHaveBeenCalled();

    expect(newSessionError).not.toHaveBeenCalledWith(expect.objectContaining({ status: 401 }));

    // Verify that the new session can share its own refresh operation.
    const first = firstValueFrom(service.refreshAccessToken());
    const second = firstValueFrom(service.refreshAccessToken());

    const newRequest = httpTesting.expectOne(refreshUrl);

    const response = {
      access_token: 'session-b-refreshed-token',
    };

    newRequest.flush(response);

    expect(await Promise.all([first, second])).toEqual([response, response]);

    expect(subscription.closed).toBe(true);
  });
});
