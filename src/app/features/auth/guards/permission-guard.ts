import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { selectAuthState } from '../store/auth.selectors';
import { filter, map } from 'rxjs';
import { hasAllPermissions } from '../../access-control/authorization';

export const permissionGuard = (permissions: string[]): CanActivateFn => {
  return () => {
    const store = inject(Store);
    const router = inject(Router);
    return store.select(selectAuthState).pipe(
      filter((state) => state.status !== 'checking'),
      map((state) => {
        if (state.user == null) {
          return router.createUrlTree(['/login']);
        }
        if (!hasAllPermissions(state.user, permissions)) {
          return router.createUrlTree(['/']);
        }
        return true;
      }),
    );
  };
};
