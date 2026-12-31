import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { UsersService } from '../../services/users';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Role, User } from '../../../../shared/models/types';
import { catchError, EMPTY, filter, finalize, map, switchMap } from 'rxjs';
import { getApiErrorMessage } from '../../../../shared/api/api-error.utils';
import { Store } from '@ngrx/store';
import { hasPermission, canManageUser, canAssignRole } from '../../../access-control/authorization';
import { selectCurrentUser } from '../../../auth/store/auth.selectors';
import { Dialog } from '@angular/cdk/dialog';
import {
  ConfirmDialog,
  ConfirmDialogData,
} from '../../../../shared/components/dialogs/confirm-dialog/confirm-dialog';
import { RolesService } from '../../../../shared/services/roles';
import {
  ChangeRoleDialog,
  ChangeRoleDialogData,
} from '../../components/change-role-dialog/change-role-dialog';

@Component({
  imports: [RouterLink],
  selector: 'app-user-details',
  templateUrl: './user-details.html',
  host: { class: 'flex-1 bg-slate-50 px-4 py-8 sm:px-6 lg:px-8' },
})
export class UserDetails implements OnInit {
  back = '← Back to Users';
  readonly route = inject(ActivatedRoute);
  readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly store = inject(Store);
  readonly currentUser = this.store.selectSignal(selectCurrentUser);
  readonly user = signal<User | null>(null);
  readonly userService = inject(UsersService);
  readonly error = signal('');
  readonly isLoading = signal(false);
  readonly isUpdatingStatus = signal(false);
  readonly statusError = signal('');
  readonly isDeleting = signal(false);
  readonly deleteError = signal('');
  private readonly roleService = inject(RolesService);
  readonly roles = signal<Role[]>([]);
  readonly rolesError = signal<string | null>(null);
  readonly isLoadingRoles = signal(false);
  private readonly dialog = inject(Dialog);
  readonly isMutationPending = computed(() => this.isDeleting() || this.isUpdatingStatus());
  readonly canManageTargetUser = computed(() => {
    const actor = this.currentUser();
    const target = this.user();

    if (!actor || !target) {
      return false;
    }
    return canManageUser(actor, target);
  });
  readonly canChangeStatus = computed(() => {
    return hasPermission(this.currentUser(), 'user.update') && this.canManageTargetUser();
  });
  readonly canChangeRole = computed(() => {
    return hasPermission(this.currentUser(), 'user.change_role') && this.canManageTargetUser();
  });
  readonly canDeleteUser = computed(() => {
    return hasPermission(this.currentUser(), 'user.delete') && this.canManageTargetUser();
  });
  readonly assignableRoles = computed(() => {
    const actor = this.currentUser();
    const target = this.user();

    if (this.isLoadingRoles() || !actor || !target) {
      return [];
    }

    return this.roles().filter((role) => canAssignRole(actor, role) && role.id !== target.role.id);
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
    if (hasPermission(this.currentUser(), 'user.change_role')) {
      this.loadRoles();
    }
  }
  loadRoles() {
    this.isLoadingRoles.set(true);
    this.rolesError.set(null);
    this.roleService
      .getRoles()
      .pipe(
        finalize(() => {
          this.isLoadingRoles.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.roles.set(response);
        },
        error: () => this.rolesError.set('Could not fetch roles'),
      });
  }
  changeStatusRequest() {
    const user = this.user();
    if (!user || this.isMutationPending() || !this.canChangeStatus()) {
      return;
    }
    const dialogRef = this.dialog.open(ConfirmDialog, {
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
      .subscribe((updatedUser) => {
        const currentId = this.route.snapshot.paramMap.get('userId');

        if (updatedUser.id === currentId) {
          this.user.set(updatedUser);
        }
      });
  }

  deleteUserRequest() {
    const user = this.user();
    if (!user || !this.canDeleteUser() || user.is_active || this.isMutationPending()) {
      return;
    }
    const dialogRef = this.dialog.open(ConfirmDialog, {
      width: '640px',
      maxWidth: '95vw',
      maxHeight: '90dvh',
      disableClose: true,
      data: {
        title: 'Delete User',
        message: `Delete User ${user.first_name} ${user.last_name}? This action cannot be undone.`,
        cancelLabel: 'Cancel',
        confirmLabel: 'Confirm',
      } satisfies ConfirmDialogData,
    });
    dialogRef.closed
      .pipe(
        filter((confirmation) => confirmation === true),
        switchMap(() => {
          this.isDeleting.set(true);
          this.deleteError.set('');
          return this.userService.deleteUser(user.id).pipe(
            catchError((error: unknown) => {
              this.deleteError.set(getApiErrorMessage(error));
              return EMPTY;
            }),
            finalize(() => this.isDeleting.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        const currentId = this.route.snapshot.paramMap.get('userId');

        if (user.id === currentId) {
          this.router.navigate(['/users']);
        }
      });
  }
  changeRoleRequest() {
    const user = this.user();
    if (
      !user ||
      this.isMutationPending() ||
      this.assignableRoles().length === 0 ||
      !this.canChangeRole() ||
      !!this.rolesError()
    ) {
      return;
    }
    const dialogRef = this.dialog.open<User>(ChangeRoleDialog, {
      width: '640px',
      maxWidth: '95vw',
      maxHeight: '90dvh',
      disableClose: true,
      data: {
        user: user,
        assignableRoles: this.assignableRoles(),
      } satisfies ChangeRoleDialogData,
    });
    dialogRef.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((updatedUser) => {
      if (updatedUser && updatedUser.id === this.route.snapshot.paramMap.get('userId')) {
        this.user.set(updatedUser);
      }
    });
  }
}
