import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { filter, map } from 'rxjs';
import { selectAuthStatus } from '../store/auth.selectors';

export const guestGuard: CanActivateFn = () => {
  const store = inject(Store);
  const router = inject(Router);
  return store.select(selectAuthStatus).pipe(
    filter((status) => status !== 'checking'),
    map((status) => {
      if (status == 'authenticated') {
        return router.createUrlTree(['/profile']);
      }
      return true;
    }),
  );
};
