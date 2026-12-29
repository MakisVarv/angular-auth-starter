import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { UsersService } from '../../services/users';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { User } from '../../../../shared/models/types';
import { catchError, EMPTY, filter, finalize, map, switchMap } from 'rxjs';
import { getApiErrorMessage } from '../../../../shared/api/api-error.utils';

@Component({
  imports: [RouterLink],
  selector: 'app-user-details',
  templateUrl: './user-details.html',
  host: { class: 'flex-1 bg-slate-50 px-4 py-8 sm:px-6 lg:px-8' },
})
export class UserDetails implements OnInit {
  back = '← Back to Users';
  readonly userService = inject(UsersService);
  readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  error = signal('');
  isLoading = signal(false);
  readonly user = signal<User | null>(null);
  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get('userId')),
        filter((id) => id !== null),
        switchMap((id) => {
          this.isLoading.set(true);
          this.error.set('');
          this.user.set(null);
          return this.userService.getUser(id).pipe(
            catchError((error: unknown) => {
              this.error.set(getApiErrorMessage(error));
              return EMPTY;
            }),
            finalize(() => {
              this.isLoading.set(false);
            }),
          );
        }),

        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((user) => this.user.set(user));
  }
}
