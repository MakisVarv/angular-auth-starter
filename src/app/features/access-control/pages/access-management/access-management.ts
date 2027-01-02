import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { catchError, EMPTY, filter, finalize, switchMap } from 'rxjs';
import { Permission, Role } from '../../../../shared/models/types';
import { RolesService } from '../../../../shared/services/roles';
import { selectCurrentUser } from '../../../auth/store/auth.selectors';
import {
  CreateRoleDialog,
  CreateRoleDialogData,
} from '../../components/create-role-dialog/create-role-dialog';
import { Dialog } from '@angular/cdk/dialog';
import { canManageRole, hasPermission, isProtectedRole, MAX_ROLE_LEVEL } from '../../authorization';
import {
  EditRoleDialog,
  EditRoleDialogData,
} from '../../components/edit-role-dialog/edit-role-dialog';
import { getApiErrorMessage } from '../../../../shared/api/api-error.utils';
import {
  ConfirmDialog,
  ConfirmDialogData,
} from '../../../../shared/components/dialogs/confirm-dialog/confirm-dialog';
import { PermissionsService } from '../../services/permissions';

@Component({
  imports: [],
  selector: 'app-access-management',
  templateUrl: './access-management.html',
  host: { class: 'flex-1 bg-slate-50 px-4 py-8 sm:px-6 lg:px-8' },
})
export class AccessManagement implements OnInit {
  private readonly store = inject(Store);
  readonly currentUser = this.store.selectSignal(selectCurrentUser);
  private readonly roleService = inject(RolesService);
  private readonly permissionService = inject(PermissionsService);
  readonly isLoading = signal(false);
  readonly roles = signal<Role[]>([]);
  readonly error = signal<string | null>(null);
  readonly permissionLoading = signal(false);
  readonly permissions = signal<Permission[]>([]);
  readonly permissionsError = signal<string | null>(null);
  private readonly destroyRef = inject(DestroyRef);
  readonly selectedRoleId = signal<string | null>(null);
  readonly selectedRole = computed<Role | null>(() => {
    if (this.selectedRoleId() == null) return null;
    const role = this.roles().find((r) => r.id === this.selectedRoleId());
    return role ?? null;
  });
  readonly availablePermissions = computed(() => {
    const role = this.selectedRole();
    if (role === null || !this.canReadPermissions()) return [];
    return this.permissions().filter(
      (p) => !role.permissions.some((permission) => permission.id === p.id),
    );
  });
  readonly canReadPermissions = computed(() => {
    const user = this.currentUser();
    if (user == null) return false;
    return hasPermission(user, 'permission.read');
  });
  readonly canManagePermissions = computed(() => {
    const user = this.currentUser();
    const role = this.selectedRole();
    if (user == null || role == null) return false;
    return hasPermission(user, 'role.assign_permission') && canManageRole(user, role);
  });
  readonly canCreateRole = computed(() => {
    const user = this.currentUser();
    if (user == null) return false;
    return hasPermission(user, 'role.create');
  });
  readonly canEditRole = computed(() => {
    const user = this.currentUser();
    const role = this.selectedRole();
    if (user === null || role === null) return false;
    return hasPermission(user, 'role.update') && canManageRole(user, role);
  });
  readonly canDeleteRole = computed(() => {
    const user = this.currentUser();
    const role = this.selectedRole();
    if (user === null || role === null) return false;
    return (
      hasPermission(user, 'role.delete') && canManageRole(user, role) && !isProtectedRole(role)
    );
  });
  readonly isDeleting = signal(false);
  readonly deleteError = signal('');
  private readonly dialog = inject(Dialog);
  ngOnInit(): void {
    this.loadRoles();
    if (this.canReadPermissions()) {
      this.loadPermissions();
    }
  }
  selectRole(roleId: string): void {
    if (this.isDeleting()) return;

    this.deleteError.set('');
    this.selectedRoleId.set(roleId);
  }
  loadPermissions() {
    this.permissionLoading.set(true);
    this.permissionsError.set(null);
    this.permissionService
      .getPermissions()
      .pipe(
        finalize(() => {
          this.permissionLoading.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.permissions.set(response);
        },
        error: () => this.permissionsError.set('Could not fetch permissions'),
      });
  }
  loadRoles() {
    this.isLoading.set(true);
    this.error.set(null);
    this.roleService
      .getRoles()
      .pipe(
        finalize(() => {
          this.isLoading.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.roles.set(response);
        },
        error: () => this.error.set('Could not fetch roles'),
      });
  }

  openCreateRoleDialog() {
    const user = this.currentUser();
    if (!user || this.isDeleting()) return;
    const dialogRef = this.dialog.open<Role>(CreateRoleDialog, {
      width: '640px',
      maxWidth: '95vw',
      maxHeight: '90dvh',
      autoFocus: 'dialog',
      disableClose: true,
      data: {
        maxLevel: user.role.level === MAX_ROLE_LEVEL ? user.role.level : user.role.level - 1,
      } satisfies CreateRoleDialogData,
    });
    dialogRef.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((role) => {
      if (role) {
        this.loadRoles();
      }
    });
  }
  openEditRoleDialog() {
    const user = this.currentUser();
    const role = this.selectedRole();
    if (!user || !role || !this.canEditRole() || this.isDeleting()) return;
    const dialogRef = this.dialog.open<Role>(EditRoleDialog, {
      width: '640px',
      maxWidth: '95vw',
      maxHeight: '90dvh',
      autoFocus: 'dialog',
      disableClose: true,
      data: {
        role: role,
        maxLevel: user.role.level === MAX_ROLE_LEVEL ? user.role.level : user.role.level - 1,
      } satisfies EditRoleDialogData,
    });
    dialogRef.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((role) => {
      if (role) {
        this.loadRoles();
      }
    });
  }
  deleteRoleRequest() {
    const user = this.currentUser();
    const role = this.selectedRole();
    if (!user || !role || !this.canDeleteRole() || this.isDeleting()) {
      return;
    }
    const dialogRef = this.dialog.open(ConfirmDialog, {
      width: '640px',
      maxWidth: '95vw',
      maxHeight: '90dvh',
      disableClose: true,
      data: {
        title: 'Delete Role',
        message: `Delete Role ${role.name} ? This action cannot be undone.`,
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
          return this.roleService.deleteRole(role.id).pipe(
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
        this.selectedRoleId.set(null);
        this.loadRoles();
      });
  }
}
