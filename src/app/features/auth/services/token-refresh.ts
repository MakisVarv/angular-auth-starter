import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { getCookie } from '../../../shared/utils/cookies';
import { RefreshTokenResponse } from '../types';
import {
  catchError,
  endWith,
  finalize,
  ignoreElements,
  Observable,
  of,
  shareReplay,
  throwError,
} from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Token } from './token';

@Service()
export class TokenRefresh {
  private readonly http = inject(HttpClient);
  private readonly authUrl = `${environment.apiUrl}/auth`;
  private refresh$: Observable<RefreshTokenResponse | null> | null = null;
  private refreshGeneration: number | null = null;
  private readonly tokenService = inject(Token);
  waitForActiveRefresh(): Observable<void> {
    if (!this.refresh$) return of(void 0);
    return this.refresh$.pipe(
      ignoreElements(),
      endWith(void 0),
      catchError(() => of(void 0)),
    );
  }
  refreshAccessToken(): Observable<RefreshTokenResponse | null> {
    if (this.refresh$ !== null) {
      if (this.refreshGeneration !== this.tokenService.getSessionGeneration()) {
        return throwError(() => new Error('Refresh belongs to a previous session.'));
      }

      return this.refresh$;
    }
    const csrfToken = getCookie('csrf_refresh_token');

    if (csrfToken == null) {
      return of(null);
    }
    this.refreshGeneration = this.tokenService.getSessionGeneration();

    this.refresh$ = this.http
      .post<RefreshTokenResponse>(
        `${this.authUrl}/refresh`,
        {},
        {
          headers: {
            'X-CSRF-TOKEN': csrfToken,
          },
          withCredentials: true,
        },
      )
      .pipe(
        finalize(() => {
          this.refresh$ = null;
          this.refreshGeneration = null;
        }),
        shareReplay(1),
      );
    return this.refresh$;
  }
}
