import { TestBed } from '@angular/core/testing';
import { CanActivateFn, provideRouter, Router, UrlTree } from '@angular/router';
import { provideState, provideStore, Store } from '@ngrx/store';
import { firstValueFrom, isObservable, map, take } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authGuard } from '../guards/auth-guard';
import { guestGuard } from '../guards/guest-guard';
import { permissionGuard } from '../guards/permission-guard';
import { authReducer } from '../store/auth.reducer';
import { restoreSessionFailed, restoreSessionSucceeded } from '../store/auth.actions';
import { User } from '../../../shared/models/types';

describe('Authentication guards', () => {
  let store: Store;
  let router: Router;

  function createUser(permissions: string[] = []): User {
    return {
      id: 'user-1',
      email: 'user@example.com',
      first_name: 'Test',
      last_name: 'User',
      phone: null,
      is_active: true,
      role: {
        id: 'role-1',
        name: 'User',
        description: 'Default user role',
        level: 1,
        permissions: permissions.map((name, index) => ({
          id: `permission-${index}`,
          name,
          description: name,
        })),
      },
    };
  }

  function runGuard(guard: CanActivateFn) {
    const snapshot = router.routerState.snapshot;

    const result = TestBed.runInInjectionContext(() => guard(snapshot.root, snapshot));

    if (!isObservable(result)) {
      throw new Error('Expected guard to return an Observable.');
    }

    return result.pipe(
      take(1),
      map((value) => (value instanceof UrlTree ? router.serializeUrl(value) : value)),
    );
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideStore(), provideState('auth', authReducer)],
    });

    store = TestBed.inject(Store);
    router = TestBed.inject(Router);
  });

  describe('Session restoration', () => {
    it.each([
      {
        name: 'authGuard',
        guard: authGuard,
        expected: '/login',
      },
      {
        name: 'guestGuard',
        guard: guestGuard,
        expected: true,
      },
      {
        name: 'permissionGuard',
        guard: permissionGuard(['dashboard.read']),
        expected: '/login',
      },
    ])('$name should wait until session restoration finishes', ({ guard, expected }) => {
      const next = vi.fn();

      const subscription = runGuard(guard).subscribe(next);

      expect(next).not.toHaveBeenCalled();

      store.dispatch(restoreSessionFailed());

      expect(next).toHaveBeenCalledExactlyOnceWith(expected);
      expect(subscription.closed).toBe(true);
    });
  });

  describe('authGuard', () => {
    it('should allow an authenticated user', async () => {
      store.dispatch(restoreSessionSucceeded({ user: createUser() }));

      expect(await firstValueFrom(runGuard(authGuard))).toBe(true);
    });
  });

  describe('guestGuard', () => {
    it('should redirect an authenticated user with dashboard permission', async () => {
      store.dispatch(
        restoreSessionSucceeded({
          user: createUser(['dashboard.read']),
        }),
      );

      expect(await firstValueFrom(runGuard(guestGuard))).toBe('/dashboard');
    });

    it('should redirect an authenticated user without dashboard permission to profile', async () => {
      store.dispatch(restoreSessionSucceeded({ user: createUser() }));

      expect(await firstValueFrom(runGuard(guestGuard))).toBe('/profile');
    });
  });

  describe('permissionGuard', () => {
    it('should allow a user with all required permissions', async () => {
      store.dispatch(
        restoreSessionSucceeded({
          user: createUser(['users.read', 'users.update']),
        }),
      );

      const guard = permissionGuard(['users.read', 'users.update']);

      expect(await firstValueFrom(runGuard(guard))).toBe(true);
    });

    it('should redirect a user missing a required permission', async () => {
      store.dispatch(
        restoreSessionSucceeded({
          user: createUser(['users.read']),
        }),
      );

      const guard = permissionGuard(['users.read', 'users.update']);

      expect(await firstValueFrom(runGuard(guard))).toBe('/');
    });
  });
});
