import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { finalize } from 'rxjs';
import { Role } from '../../../../shared/models/types';
import { RolesService } from '../../../../shared/services/roles';
import { selectCurrentUser } from '../../../auth/store/auth.selectors';
import {
  CreateRoleDialog,
  CreateRoleDialogData,
} from '../../components/create-role-dialog/create-role-dialog';
import { Dialog } from '@angular/cdk/dialog';
import { canManageRole, hasPermission, MAX_ROLE_LEVEL } from '../../authorization';
import {
  EditRoleDialog,
  EditRoleDialogData,
} from '../../components/edit-role-dialog/edit-role-dialog';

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
  readonly isLoading = signal(false);
  readonly roles = signal<Role[]>([]);
  readonly error = signal<string | null>(null);
  private readonly destroyRef = inject(DestroyRef);
  readonly selectedRoleId = signal<string | null>(null);
  readonly selectedRole = computed<Role | null>(() => {
    if (this.selectedRoleId() == null) return null;
    const role = this.roles().find((r) => r.id === this.selectedRoleId());
    return role ?? null;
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
  private readonly dialog = inject(Dialog);
  ngOnInit(): void {
    this.loadRoles();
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
    if (!user) return;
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
    if (user == null || role === null) return;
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
}
