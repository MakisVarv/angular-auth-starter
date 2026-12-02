import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { filter, map } from 'rxjs';
import { selectAuthState } from '../store/auth.selectors';
import { getAuthenticatedDestination } from '../navigation';

export const guestGuard: CanActivateFn = () => {
  const store = inject(Store);
  const router = inject(Router);
  return store.select(selectAuthState).pipe(
    filter((state) => state.status !== 'checking'),
    map((state) => {
      const user = state.user;
      const status = state.status;
      if (user === null) {
        return true;
      }
      if (status == 'authenticated') {
        const dest = getAuthenticatedDestination(user);
        return router.createUrlTree([dest]);
      }
      return true;
    }),
  );
};
