import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { UsersService } from '../../services/users';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { User } from '../../../../shared/models/types';
import { catchError, EMPTY, filter, finalize, map, switchMap } from 'rxjs';
import { getApiErrorMessage } from '../../../../shared/api/api-error.utils';
import { Store } from '@ngrx/store';
import { hasPermission, canManageUser } from '../../../access-control/authorization';
import { selectCurrentUser } from '../../../auth/store/auth.selectors';
import { Dialog } from '@angular/cdk/dialog';
import {
  ConfirmDialog,
  ConfirmDialogData,
} from '../../../../shared/components/dialogs/confirm-dialog/confirm-dialog';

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
  readonly error = signal('');
  readonly statusError = signal('');
  isLoading = signal(false);
  isUpdatingStatus = signal(false);
  readonly user = signal<User | null>(null);
  private readonly store = inject(Store);
  readonly currentUser = this.store.selectSignal(selectCurrentUser);
  private readonly confirmDialog = inject(Dialog);
  readonly canChangeStatus = computed(() => {
    const actor = this.currentUser();
    const target = this.user();

    if (!actor || !target) {
      return false;
    }
    return hasPermission(actor, 'user.update') && canManageUser(actor, target);
  });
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
  changeStatusRequest() {
    const user = this.user();
    if (!user) {
      return;
    }
    const dialogRef = this.confirmDialog.open(ConfirmDialog, {
      width: '640px',
      maxWidth: '95vw',
      maxHeight: '90dvh',
      disableClose: true,
      data: {
        title: user.is_active ? 'Deactivate User' : 'Activate User',
        message: `${user.is_active ? 'Deactivate' : 'Activate'} user: ${user.first_name} ${user.last_name}`,
        cancelLabel: 'Cancel',
        confirmLabel: 'Confirm',
      } satisfies ConfirmDialogData,
    });
    dialogRef.closed
      .pipe(
        filter((confirmation) => confirmation === true),
        switchMap(() => {
          this.isUpdatingStatus.set(true);
          this.statusError.set('');
          return this.userService.updateUserStatus(user.id, !user.is_active).pipe(
            catchError((error: unknown) => {
              this.statusError.set(getApiErrorMessage(error));
              return EMPTY;
            }),
            finalize(() => this.isUpdatingStatus.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((user) => this.user.set(user));
  }
}
