import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { selectAuthStatus } from '../store/auth.selectors';
import { filter, map } from 'rxjs';

export const authGuard: CanActivateFn = () => {
  const store = inject(Store);
  const router = inject(Router);
  return store.select(selectAuthStatus).pipe(
    filter((status) => status !== 'checking'),
    map((status) => {
      if (status == 'unauthenticated') {
        return router.createUrlTree(['/login']);
      }
      return true;
    }),
  );
};
